"use client";

import { TimeoutError } from "./sandbox";
import type { RunResponse, TestSpec } from "./worker-main";

/**
 * Runs languages with a large runtime: Python, C# and SQL. The isolation is the same
 * as in sandbox.ts: a worker inside an iframe with an opaque origin. Starting
 * the runtime takes seconds, so the iframe is kept for later runs, and the
 * runtime itself gives every run a clean state. The iframe is thrown away
 * after a timeout or a crash.
 */

const LOAD_TIMEOUT_MS = 180_000;

export type ProgramRequest = { code: string; tests?: TestSpec[] };

type Options = {
  /** The name of the language in messages. */
  label: string;
  /**
   * The code of the worker. It receives `{ id, request }` and the `context`, and answers with
   * `{ id, started: true }` when the runtime is loaded and `{ id, response, fatal? }` at the end.
   */
  source: string;
  context: () => Record<string, string>;
  onLoaded: () => void;
};

type Message = { ready?: boolean; id?: string; started?: boolean; fatal?: boolean; response?: RunResponse };

const bootstrap = (label: string) => `<!doctype html><meta charset="utf-8"><script>
let worker;
addEventListener("message", (event) => {
  if (event.source !== parent) return;
  const { source, ...data } = event.data || {};
  if (typeof source !== "string") return;
  if (!worker) {
    // All of them need a module worker. With an opaque origin, browsers start those from data: but not from blob: URLs.
    worker = new Worker("data:text/javascript;charset=utf-8," + encodeURIComponent(source), { type: "module" });
    worker.onmessage = (e) => parent.postMessage(e.data, "*");
    worker.onerror = (e) => {
      e.preventDefault();
      const error = { name: "Error", message: "${label} could not be started. " + (e.message || "") };
      parent.postMessage({ id: data.id, fatal: true, response: { console: [], error, durationMs: 0 } }, "*");
    };
  }
  worker.postMessage(data);
});
parent.postMessage({ ready: true }, "*");
</script>`;

export function createWorkerSandbox({ label, source, context, onLoaded }: Options) {
  let frame: Promise<HTMLIFrameElement> | null = null;

  function openFrame(): Promise<HTMLIFrameElement> {
    frame ??= new Promise((resolve) => {
      const iframe = document.createElement("iframe");
      iframe.setAttribute("sandbox", "allow-scripts");
      iframe.setAttribute("aria-hidden", "true");
      iframe.tabIndex = -1;
      iframe.style.cssText = "position:absolute;width:0;height:0;border:0;visibility:hidden";
      const onReady = (event: MessageEvent) => {
        if (event.source !== iframe.contentWindow || !(event.data as Message)?.ready) return;
        window.removeEventListener("message", onReady);
        resolve(iframe);
      };
      window.addEventListener("message", onReady);
      iframe.srcdoc = bootstrap(label);
      document.body.appendChild(iframe);
    });
    return frame;
  }

  async function execute(request: ProgramRequest, timeoutMs: number): Promise<RunResponse> {
    const iframe = await openFrame();
    const id = Math.random().toString(36).slice(2);
    return new Promise<RunResponse>((resolve, reject) => {
      const finish = (discard: boolean) => {
        clearTimeout(timer);
        window.removeEventListener("message", onMessage);
        if (discard) {
          iframe.remove();
          frame = null;
        }
      };
      const stopAfter = (ms: number, error: Error) =>
        setTimeout(() => {
          finish(true);
          reject(error);
        }, ms);
      // The download has its own, generous limit. The clock for the code starts afterwards.
      let timer = stopAfter(
        LOAD_TIMEOUT_MS,
        new Error(`${label} could not be loaded. Check your connection.`),
      );

      const onMessage = (event: MessageEvent) => {
        if (event.source !== iframe.contentWindow) return;
        const data = event.data as Message;
        if (data?.id !== id) return;
        if (data.started) {
          onLoaded();
          clearTimeout(timer);
          timer = stopAfter(timeoutMs, new TimeoutError(timeoutMs));
        } else if (data.response) {
          finish(Boolean(data.fatal));
          resolve(data.response);
        }
      };
      window.addEventListener("message", onMessage);
      iframe.contentWindow?.postMessage({ ...context(), id, source, request }, "*");
    });
  }

  let queue: Promise<unknown> = Promise.resolve();

  /** Runs one program after another: they share the runtime. */
  return function run(request: ProgramRequest, timeoutMs = 10_000): Promise<RunResponse> {
    const result = queue.then(() => execute(request, timeoutMs));
    queue = result.catch(() => undefined);
    return result;
  };
}
