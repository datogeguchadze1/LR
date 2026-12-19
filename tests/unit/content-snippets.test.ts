import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { describeDiagnostic, moduleSource } from "@/features/runner/type-check";
import { compileInNode } from "../support/typescript";

/**
 * Runnable TypeScript snippets in lessons must compile. A snippet that shows an
 * error on purpose marks exactly the rejected lines with a comment `// error`.
 */

const root = join(process.cwd(), "src", "content", "directions");
const snippets = readdirSync(root).flatMap((direction) => {
  const lessons = join(root, direction, "lessons");
  if (!existsSync(lessons)) return [];
  return readdirSync(lessons).flatMap((lesson) =>
    ["en", "ka"].flatMap((locale) => {
      const text = readFileSync(join(lessons, lesson, `${locale}.md`), "utf8").replace(/\r\n/g, "\n");
      return [...text.matchAll(/^```ts title="(.+?)" runnable\n([\s\S]*?)^```/gm)].map(
        ([, title, code]) => [`${lesson}/${locale}/${title}`, code] as const,
      );
    }),
  );
});

describe("runnable TypeScript snippets", () => {
  it("finds snippets to check", () => {
    expect(snippets.length).toBeGreaterThan(0);
  });

  it.each(snippets)("%s has only the errors it announces", async (_name, code) => {
    const source = moduleSource(code);
    const { diagnostics } = await compileInNode(source);
    const found = diagnostics.map((d) => describeDiagnostic(source, d));
    const lines = [...new Set(found.map((d) => Number(/^Line (\d+)/.exec(d)?.[1])))];
    const announced = code.split("\n").flatMap((line, i) => (/\/\/ error\b/.test(line) ? [i + 1] : []));
    expect(lines, found.join("\n")).toEqual(announced);
  });
});
