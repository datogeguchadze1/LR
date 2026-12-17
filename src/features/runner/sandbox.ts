"use client";

import { createExpect } from "./expect";
import { workerMain, type RunRequest, type RunResponse } from "./worker-main";

/**
 * Runs untrusted JavaScript away from the application:
 *
 *   page --postMessage--> sandboxed iframe (opaque origin) --> Web Worker
 *
 * The iframe has `sandbox="allow-scripts"` without `allow-same-origin`, so code
 * cannot read cookies, storage or the page, and its requests carry no session.
 * The worker keeps the iframe responsive; on timeout the iframe is removed,
 * which terminates the worker and any infinite loop.
 */

const WORKER_SOURCE = `"use strict";\n(${workerMain.toString()})(${createExpect.toString()});`;

const BOOTSTRAP = `<!doctype html><meta charset="utf-8"><script>
let worker;
addEventListener("message", (event) => {
  if (event.source !== parent) return;
  const { id, source, request } = event.data || {};
  if (typeof source !== "string") return;
  try {
    const url = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
    worker = new Worker(url);
    URL.revokeObjectURL(url);
    worker.onmessage = (e) => parent.postMessage({ id, response: e.data }, "*");
    worker.onerror = (e) => {
      e.preventDefault();
      parent.postMessage({ id, response: { console: [], error: { name: "Error", message: e.message || "Worker error" }, durationMs: 0 } }, "*");
    };
    worker.postMessage(request);
  } catch (error) {
    parent.postMessage({ id, response: { console: [], error: { name: "Error", message: String(error) }, durationMs: 0 } }, "*");
  }
});
parent.postMessage({ ready: true }, "*");
</script>`;

export class TimeoutError extends Error {
  constructor(ms: number) {
    super(`Execution stopped after ${ms / 1000} seconds. Check for an infinite loop.`);
    this.name = "TimeoutError";
  }
}

export async function runInSandbox(request: RunRequest, timeoutMs = 5000): Promise<RunResponse> {
  const iframe = document.createElement("iframe");
  iframe.setAttribute("sandbox", "allow-scripts");
  iframe.setAttribute("aria-hidden", "true");
  iframe.tabIndex = -1;
  iframe.style.cssText = "position:absolute;width:0;height:0;border:0;visibility:hidden";
  const id = Math.random().toString(36).slice(2);

  return new Promise<RunResponse>((resolve, reject) => {
    let timer: ReturnType<typeof setTimeout> | undefined;

    const cleanup = () => {
      clearTimeout(timer);
      window.removeEventListener("message", onMessage);
      iframe.remove();
    };

    const onMessage = (event: MessageEvent) => {
      if (event.source !== iframe.contentWindow) return;
      const data = event.data as { ready?: boolean; id?: string; response?: RunResponse };
      if (data?.ready) {
        iframe.contentWindow?.postMessage({ id, source: WORKER_SOURCE, request }, "*");
        timer = setTimeout(() => {
          cleanup();
          reject(new TimeoutError(timeoutMs));
        }, timeoutMs);
        return;
      }
      if (data?.id === id && data.response) {
        cleanup();
        resolve(data.response);
      }
    };

    window.addEventListener("message", onMessage);
    iframe.srcdoc = BOOTSTRAP;
    document.body.appendChild(iframe);
  });
}
