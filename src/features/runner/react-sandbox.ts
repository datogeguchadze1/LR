"use client";

import { createExpect } from "./expect";
import { reactMain, type ReactRequest, type ReactResponse } from "./react-main";
import { TimeoutError } from "./sandbox";
import type { ConsoleEntry } from "./worker-main";

/**
 * React needs a document, so its code runs in the iframe itself and not in a
 * worker. The isolation is the same as in sandbox.ts: `allow-scripts` without
 * `allow-same-origin`, so the code has no access to the application. `allow-forms` is
 * needed because browsers otherwise do not even report the submit event. An
 * endless loop is stopped by the guard that react-transform.ts inserts.
 */

const KIT_URL = "/vendor/react/kit.js";

const MAIN_SOURCE = `(${reactMain.toString()})`;
const EXPECT_SOURCE = `(${createExpect.toString()})`;

/** `dark` only concerns the visible preview. */
export function sandboxDocument(dark: boolean): string {
  return `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>Preview</title>
<style>
:root { color-scheme: ${dark ? "dark" : "light"}; }
body { margin: 0; padding: 16px; font: 15px/1.6 system-ui, sans-serif; overflow-wrap: anywhere;
  color: ${dark ? "#e6e9ee" : "#12151a"}; background: ${dark ? "#0a0c10" : "#ffffff"}; }
button, input, select, textarea { font: inherit; max-width: 100%; }
</style>
<body><div id="root"></div><script>
addEventListener("message", async (event) => {
  if (event.source !== parent) return;
  const { id, kit, main, expect, request } = event.data || {};
  if (typeof kit !== "string") return;
  const send = (data) => parent.postMessage({ id, ...data }, "*");
  try {
    if (!globalThis.__reactKit) {
      const script = document.createElement("script");
      script.textContent = kit;
      document.head.append(script);
    }
    if (request.mode === "preview") {
      // Browsers pause ResizeObserver while the frame is off-screen, so changes are measured as well.
      const measure = () => send({ height: document.documentElement.offsetHeight });
      new ResizeObserver(measure).observe(document.body);
      new MutationObserver(measure).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true });
    }
    const response = await (0, eval)(main)(__reactKit, (0, eval)(expect), request, (entry) => send({ entry }));
    send({ response });
  } catch (error) {
    send({ response: { console: [], error: { name: "Error", message: String(error && error.message || error) }, durationMs: 0, hasApp: false } });
  }
});
parent.postMessage({ ready: true }, "*");
</script></body></html>`;
}

let kit: Promise<string> | null = null;

export function loadReactKit(): Promise<string> {
  kit ??= fetch(KIT_URL)
    .then((response) => {
      if (!response.ok) throw new Error("React could not be loaded. Check your connection.");
      return response.text();
    })
    .catch((error: unknown) => {
      kit = null; // Try again on the next run.
      throw error;
    });
  return kit;
}

type Handlers = {
  onEntry?: (entry: ConsoleEntry) => void;
  onHeight?: (height: number) => void;
  onResponse: (response: ReactResponse) => void;
  onReady?: () => void;
};

/** Sends the request as soon as the iframe is ready. Returns a function that stops listening. */
export function connect(iframe: HTMLIFrameElement, kitSource: string, request: ReactRequest, on: Handlers) {
  const id = Math.random().toString(36).slice(2);
  const onMessage = (event: MessageEvent) => {
    if (event.source !== iframe.contentWindow) return;
    const data = event.data as {
      ready?: boolean;
      id?: string;
      entry?: ConsoleEntry;
      height?: number;
      response?: ReactResponse;
    };
    if (data?.ready) {
      on.onReady?.();
      iframe.contentWindow?.postMessage(
        { id, kit: kitSource, main: MAIN_SOURCE, expect: EXPECT_SOURCE, request },
        "*",
      );
      return;
    }
    if (data?.id !== id) return;
    if (data.entry) on.onEntry?.(data.entry);
    if (typeof data.height === "number") on.onHeight?.(data.height);
    if (data.response) on.onResponse(data.response);
  };
  window.addEventListener("message", onMessage);
  return () => window.removeEventListener("message", onMessage);
}

export async function runReactTests(request: ReactRequest, timeoutMs: number): Promise<ReactResponse> {
  const kitSource = await loadReactKit();
  const iframe = document.createElement("iframe");
  iframe.setAttribute("sandbox", "allow-scripts allow-forms");
  iframe.setAttribute("aria-hidden", "true");
  iframe.tabIndex = -1;
  iframe.style.cssText =
    "position:fixed;left:0;top:0;width:800px;height:600px;max-width:100%;border:0;visibility:hidden;pointer-events:none";

  return new Promise<ReactResponse>((resolve, reject) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const finish = () => {
      clearTimeout(timer);
      disconnect();
      iframe.remove();
    };
    const disconnect = connect(iframe, kitSource, request, {
      onReady: () => {
        timer = setTimeout(() => {
          finish();
          reject(new TimeoutError(timeoutMs));
        }, timeoutMs);
      },
      onResponse: (response) => {
        finish();
        resolve(response);
      },
    });
    iframe.srcdoc = sandboxDocument(false);
    document.body.appendChild(iframe);
  });
}
