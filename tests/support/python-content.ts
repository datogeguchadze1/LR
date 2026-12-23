import { beforeAll } from "vitest";
import { checkContent } from "./language-content";
import { runPython, startPython } from "./python";

/** The lessons are divided among several test files, which run at the same time. */
export function checkPythonContent(shard: number, shards: number) {
  beforeAll(startPython, 60_000);
  checkContent(
    { name: "python", run: runPython, printed: /^\s*print\(.*\) {2}# (.+)$/, error: /# error\b/ },
    shard,
    shards,
  );
}
