"use client";

import { markSqlLoaded } from "./compiler-status";
import { createWorkerSandbox } from "./worker-sandbox";

/** Runs SQL with PGlite, which is PostgreSQL compiled to WebAssembly. sql-harness.ts executes the programs. */

const WORKER_SOURCE = `"use strict";
let runner;
async function start(base) {
  const get = async (url, options) => {
    const response = await fetch(url, options);
    if (!response.ok) throw new Error(url + ": " + response.status);
    return response;
  };
  // The folder has the version in its name, so that browsers can keep the files for good.
  const { version } = await (await get(base + "current.json", { cache: "no-cache" })).json();
  const folder = base + version + "/";
  const [{ PGlite }, { createSqlRunner }, fsBundle] = await Promise.all([
    import(folder + "index.js"),
    import(folder + "harness.js"),
    get(folder + "files.pack").then((r) =>
      new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).blob()),
  ]);
  const db = new PGlite({ fsBundle });
  await db.waitReady;
  return createSqlRunner(db);
}
onmessage = async ({ data }) => {
  const { id, request, base } = data;
  const fail = (message) =>
    postMessage({ id, fatal: true, response: { console: [], error: { name: "Error", message }, durationMs: 0 } });
  let run;
  try {
    runner ??= start(base);
    run = await runner;
  } catch (error) {
    return fail("The database could not be loaded. Check your connection. " + (error?.message ?? error));
  }
  postMessage({ id, started: true });
  // Lets the message out before the database blocks the worker.
  await new Promise((resolve) => setTimeout(resolve, 0));
  try {
    postMessage({ id, response: await run(request) });
  } catch (error) {
    fail("The database stopped unexpectedly. " + String(error?.message ?? error).slice(0, 300));
  }
};`;

export const runSql = createWorkerSandbox({
  label: "SQL",
  source: WORKER_SOURCE,
  context: () => ({ base: new URL("/vendor/pglite/", window.location.href).href }),
  onLoaded: markSqlLoaded,
});
