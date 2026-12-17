import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// The product rule: no emoji anywhere in the application or its content.
const EMOJI = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}️]/u;
const ROOTS = ["src", "docs", "supabase"];
const EXTENSIONS = /\.(tsx?|css|md|sql|json|svg)$/;

function walk(dir: string): string[] {
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    return [];
  }
  return entries.flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return walk(full);
    return EXTENSIONS.test(name) ? [full] : [];
  });
}

describe("no emoji policy", () => {
  it("finds no emoji characters in source, content or docs", () => {
    const offenders: string[] = [];
    for (const file of ROOTS.flatMap(walk)) {
      readFileSync(file, "utf8")
        .split("\n")
        .forEach((line, i) => {
          if (EMOJI.test(line)) offenders.push(`${file}:${i + 1}`);
        });
    }
    expect(offenders).toEqual([]);
  });
});
