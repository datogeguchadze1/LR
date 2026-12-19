import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { markdownToDocument } from "@/features/content/markdown";
import { exerciseSource } from "@/features/content/source";

/**
 * The importer accepts only part of Markdown: no quotes, no raw HTML (a bare
 * `<T>` in a sentence counts as HTML). Converting every text here finds such
 * mistakes before an import does.
 */

const root = join(process.cwd(), "src", "content", "directions");
const lessons = readdirSync(root).flatMap((direction) => {
  const dir = join(root, direction, "lessons");
  return existsSync(dir) ? readdirSync(dir).map((slug) => [slug, join(dir, slug)] as const) : [];
});

const convert = (markdown: string) => () => markdownToDocument(markdown.replace(/\r\n/g, "\n"));

describe("content Markdown", () => {
  it.each(lessons)("%s: every text can be imported", (_slug, dir) => {
    for (const locale of ["en", "ka"] as const) {
      const body = readFileSync(join(dir, `${locale}.md`), "utf8").replace(
        /^---\r?\n[\s\S]*?\r?\n---\r?\n/,
        "",
      );
      expect(convert(body), `${locale}.md`).not.toThrow();
    }
    const file = join(dir, "exercises.yaml");
    if (!existsSync(file)) return;
    for (const source of parse(readFileSync(file, "utf8")) as unknown[]) {
      const exercise = exerciseSource.parse(source);
      for (const locale of ["en", "ka"] as const) {
        expect(convert(exercise[locale].prompt), `${exercise.slug} ${locale} prompt`).not.toThrow();
        expect(convert(exercise[locale].explanation), `${exercise.slug} ${locale} explanation`).not.toThrow();
      }
    }
  });
});
