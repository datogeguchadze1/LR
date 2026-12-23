import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/** Identifies the source of the C# runner, so that an outdated build is noticed. */
export function sourceHash() {
  const hash = createHash("sha256");
  for (const file of [
    "runner/csharp/CSharpRunner.csproj",
    "runner/csharp/Program.cs",
    "runner/csharp-testkit/TestKit.csproj",
    "runner/csharp-testkit/TestKit.cs",
    "scripts/build-csharp.mjs",
  ]) {
    hash.update(readFileSync(join(process.cwd(), file), "utf8").replace(/\r\n/g, "\n"));
  }
  return hash.digest("hex").slice(0, 16);
}
