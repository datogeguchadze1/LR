"use client";

import { markCSharpLoaded } from "./compiler-status";
import { createWorkerSandbox } from "./worker-sandbox";

/** Runs C# with .NET and its compiler, Roslyn, both compiled to WebAssembly. The source is in runner/csharp. */

const WORKER_SOURCE = `"use strict";
let runner;
// Otherwise .NET takes this worker for one of its own threads and waits for instructions.
globalThis.dotnetSidecar = true;
async function start(base) {
  const get = async (url, options) => {
    const response = await fetch(url, options);
    if (!response.ok) throw new Error(url + ": " + response.status);
    return response;
  };
  // The folder has the version in its name, so that browsers can keep the files for good.
  const { version } = await (await get(base + "current.json", { cache: "no-cache" })).json();
  const folder = base + version + "/";
  const [{ dotnet }, { startCSharp }, pack] = await Promise.all([
    import(folder + "dotnet.js"),
    import(folder + "csharp-loader.js"),
    get(folder + "runtime.pack").then((r) =>
      new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()),
  ]);
  return startCSharp(dotnet, pack);
}
onmessage = async ({ data }) => {
  const { id, request, base } = data;
  const fail = (message) =>
    postMessage({ id, fatal: true, response: { console: [], error: { name: "Error", message }, durationMs: 0 } });
  let loaded;
  try {
    runner ??= start(base);
    loaded = await runner;
  } catch (error) {
    return fail("C# could not be loaded. Check your connection. " + (error?.message ?? error));
  }
  postMessage({ id, started: true });
  // Lets the message out before the program blocks the worker.
  await new Promise((resolve) => setTimeout(resolve, 0));
  try {
    postMessage({ id, response: JSON.parse(await loaded.Run(JSON.stringify(request))) });
  } catch (error) {
    fail("The program stopped the C# runtime. " + String(error?.message ?? error).slice(0, 300));
  }
};`;

export const runCSharp = createWorkerSandbox({
  label: "C#",
  source: WORKER_SOURCE,
  context: () => ({ base: new URL("/vendor/csharp/", window.location.href).href }),
  onLoaded: markCSharpLoaded,
});
