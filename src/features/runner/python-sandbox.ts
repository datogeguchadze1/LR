"use client";

import { markPythonLoaded } from "./compiler-status";
import { createWorkerSandbox } from "./worker-sandbox";

/** Runs Python with Pyodide, which is CPython compiled to WebAssembly. python-harness.py runs the programs. */

/** NumPy, pandas and other packages. Pyodide checks them against the hashes in its lock file. */
const PACKAGES = "https://cdn.jsdelivr.net/pyodide/v";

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

export const runPython = createWorkerSandbox({
  label: "Python",
  source: WORKER_SOURCE,
  context: () => ({ folder: new URL("/vendor/pyodide/", window.location.href).href, packages: PACKAGES }),
  onLoaded: markPythonLoaded,
});
