import { beforeAll } from "vitest";
import { runCSharp, startCSharp } from "./csharp";
import { checkContent } from "./language-content";

/** The lessons are divided among several test files, which run at the same time. */
export function checkCSharpContent(shard: number, shards: number) {
  beforeAll(startCSharp, 120_000);
  checkContent(
    {
      name: "csharp",
      run: runCSharp,
      printed: /^\s*Console\.WriteLine\(.*\); \/\/ (.+)$/,
      error: /\/\/ error\b/,
    },
    shard,
    shards,
  );
}
