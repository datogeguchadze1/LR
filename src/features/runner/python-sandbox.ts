"use client";

import { TimeoutError } from "./sandbox";
import { markPythonLoaded } from "./compiler-status";
import type { RunResponse, TestSpec } from "./worker-main";

/**
 * Runs Python with Pyodide, which is CPython compiled to WebAssembly. The
 * isolation is the same as in sandbox.ts: a worker inside an iframe with an
 * opaque origin. Starting Python takes a second or more, so the iframe is kept
 * for later runs; python-harness.py gives every run a clean state. The
 * iframe is thrown away after a timeout or a crash of the interpreter.
 */

const FOLDER = "/vendor/pyodide/";
/** NumPy, pandas and other packages. Pyodide checks them against the hashes in its lock file. */
const PACKAGES = "https://cdn.jsdelivr.net/pyodide/v";
const LOAD_TIMEOUT_MS = 180_000;

const WORKER_SOURCE = `"use strict";
let python;
async function start({ folder, packages }) {
  const { loadPyodide, version } = await import(folder + "pyodide.mjs");
  const harness = await fetch(folder + "harness.py").then((r) => {
    if (!r.ok) throw new Error("harness.py: " + r.status);
    return r.text();
  });
  const pyodide = await loadPyodide({ indexURL: folder, packageBaseUrl: packages + version + "/full/" });
  const scope = pyodide.toPy({ __name__: "harness" });
  pyodide.runPython(harness, { globals: scope, filename: "harness.py" });
  return { pyodide, run: scope.get("run_request") };
}
onmessage = async ({ data }) => {
  const { id, request } = data;
  const fail = (message) =>
    postMessage({ id, fatal: true, response: { console: [], error: { name: "Error", message }, durationMs: 0 } });
  let loaded;
  try {
    python ??= start(data);
    loaded = await python;
    const imports = [request.code, ...(request.tests ?? []).map((t) => t.code)].join("\\n");
    const packages = await loaded.pyodide.loadPackagesFromImports(imports, { messageCallback() {}, checkIntegrity: true });
    // The first import of pandas takes seconds. It counts as loading, not as time of the program.
    for (const { name } of packages) {
      if (name === "numpy" || name === "pandas") loaded.pyodide.runPython("import " + name);
    }
  } catch (error) {
    return fail("Python could not be loaded. Check your connection. " + (error?.message ?? error));
  }
  postMessage({ id, started: true });
  // Lets the message out before Python blocks the worker.
  await new Promise((resolve) => setTimeout(resolve, 0));
  try {
    postMessage({ id, response: JSON.parse(loaded.run(JSON.stringify(request))) });
  } catch (error) {
    fail("Python stopped unexpectedly. " + String(error?.message ?? error).slice(0, 300));
  }
};`;

const BOOTSTRAP = `<!doctype html><meta charset="utf-8"><script>
let worker;
addEventListener("message", (event) => {
  if (event.source !== parent) return;
  const { source, ...data } = event.data || {};
  if (typeof source !== "string") return;
  if (!worker) {
    // Pyodide needs a module worker. With an opaque origin, browsers start those from data: but not from blob: URLs.
    worker = new Worker("data:text/javascript;charset=utf-8," + encodeURIComponent(source), { type: "module" });
    worker.onmessage = (e) => parent.postMessage(e.data, "*");
    worker.onerror = (e) => {
      e.preventDefault();
      const error = { name: "Error", message: "Python could not be started. " + (e.message || "") };
      parent.postMessage({ id: data.id, fatal: true, response: { console: [], error, durationMs: 0 } }, "*");
    };
  }
  worker.postMessage(data);
});
parent.postMessage({ ready: true }, "*");
</script>`;

export type PythonRequest = { code: string; tests?: TestSpec[] };

type Message = { ready?: boolean; id?: string; started?: boolean; fatal?: boolean; response?: RunResponse };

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
    iframe.srcdoc = BOOTSTRAP;
    document.body.appendChild(iframe);
  });
  return frame;
}

async function execute(request: PythonRequest, timeoutMs: number): Promise<RunResponse> {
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
    let timer = stopAfter(LOAD_TIMEOUT_MS, new Error("Python could not be loaded. Check your connection."));

    const onMessage = (event: MessageEvent) => {
      if (event.source !== iframe.contentWindow) return;
      const data = event.data as Message;
      if (data?.id !== id) return;
      if (data.started) {
        markPythonLoaded();
        clearTimeout(timer);
        timer = stopAfter(timeoutMs, new TimeoutError(timeoutMs));
      } else if (data.response) {
        finish(Boolean(data.fatal));
        resolve(data.response);
      }
    };
    window.addEventListener("message", onMessage);
    const folder = new URL(FOLDER, window.location.href).href;
    iframe.contentWindow?.postMessage(
      { id, source: WORKER_SOURCE, folder, packages: PACKAGES, request },
      "*",
    );
  });
}

let queue: Promise<unknown> = Promise.resolve();

/** Runs one program after another: they share an interpreter. */
export function runPython(request: PythonRequest, timeoutMs = 10_000): Promise<RunResponse> {
  const result = queue.then(() => execute(request, timeoutMs));
  queue = result.catch(() => undefined);
  return result;
}
