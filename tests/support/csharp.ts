import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { gunzipSync } from "node:zlib";
import { startCSharp as start } from "@/features/runner/csharp-loader";
import type { RunResponse, TestSpec } from "@/features/runner/worker-main";

/** Runs C# the way src/features/runner/csharp-sandbox.ts does, but in Node.js. */

type Runner = { Run: (request: string) => Promise<string> };
let runner: Promise<Runner> | null = null;

async function load(): Promise<Runner> {
  const dist = join(process.cwd(), "runner", "csharp", "dist");
  const { dotnet } = await import(/* @vite-ignore */ pathToFileURL(join(dist, "dotnet.js")).href);
  const pack = gunzipSync(readFileSync(join(dist, "runtime.pack")));
  return start(dotnet, pack.buffer.slice(pack.byteOffset, pack.byteOffset + pack.length));
}

/** For beforeAll: starting .NET takes longer than one test may. */
export async function startCSharp() {
  await (runner ??= load());
}

export async function runCSharp(code: string, tests?: TestSpec[]): Promise<RunResponse> {
  const { Run } = await (runner ??= load());
  return JSON.parse(await Run(JSON.stringify({ code, tests }))) as RunResponse;
}
