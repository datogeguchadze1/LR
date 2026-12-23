import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { PyodideAPI } from "pyodide";
import type { RunResponse, TestSpec } from "@/features/runner/worker-main";

/** Runs Python the way src/features/runner/python-sandbox.ts does, but in Node.js. */

type Python = { pyodide: PyodideAPI; run: (request: string) => string };
let python: Promise<Python> | null = null;

async function start(): Promise<Python> {
  const folder = join(process.cwd(), "node_modules", "pyodide");
  // The packages (NumPy, pandas) are downloaded once and kept here.
  const packageCacheDir = join(process.cwd(), "node_modules", ".cache", "pyodide");
  mkdirSync(packageCacheDir, { recursive: true });
  const { loadPyodide } = (await import(
    /* @vite-ignore */ pathToFileURL(join(folder, "pyodide.mjs")).href
  )) as typeof import("pyodide");
  const pyodide = await loadPyodide({ packageCacheDir });
  const scope = pyodide.toPy({ __name__: "harness" });
  const harness = join(process.cwd(), "src", "features", "runner", "python-harness.py");
  pyodide.runPython(readFileSync(harness, "utf8"), { globals: scope, filename: "harness.py" });
  return { pyodide, run: scope.get("run_request") };
}

/** For beforeAll: starting Python takes seconds on a busy computer, longer than one test may. */
export async function startPython() {
  await (python ??= start());
}

export async function runPython(code: string, tests?: TestSpec[]): Promise<RunResponse> {
  python ??= start();
  const { pyodide, run } = await python;
  const imports = [code, ...(tests ?? []).map((t) => t.code)].join("\n");
  await pyodide.loadPackagesFromImports(imports, { messageCallback() {} });
  return JSON.parse(run(JSON.stringify({ code, tests }))) as RunResponse;
}
