import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { markdownToDocument } from "@/features/content/markdown";
import { documentToMarkdown } from "@/features/content/to-markdown";

function body(path: string) {
  return readFileSync(path, "utf8").replace(/\r\n/g, "\n").split(/^---$/m).slice(2).join("---");
}

describe("documentToMarkdown", () => {
  it("round-trips every block type", () => {
    const source = [
      "## Title {#title}",
      "Text with `code`, **bold** and a [link](https://developer.mozilla.org).",
      "1. one\n2. two",
      ':::beginner\nSimple.\n\n- a\n- b\n:::\n\n:::deep\n### Deep {#deep}\n\n```js title="a.js" runnable\nconst x = 1;\n```\n:::',
      ":::warning[Careful]\nWatch out.\n:::",
      "| A | B |\n| --- | --- |\n| `x` | y |",
      '::visualization{id="closures"}',
      '::exercise{slug="make-counter"}',
      "::knowledge-check",
    ].join("\n\n");
    const doc = markdownToDocument(source);
    expect(markdownToDocument(documentToMarkdown(doc))).toEqual(doc);
  });

  it("round-trips the real Closures lessons in both languages", () => {
    for (const locale of ["en", "ka"]) {
      const doc = markdownToDocument(
        body(`src/content/directions/04-functions-scope-closures/lessons/closures/${locale}.md`),
      );
      expect(markdownToDocument(documentToMarkdown(doc))).toEqual(doc);
    }
  });

  it("uses a longer fence when code contains backticks", () => {
    const doc = markdownToDocument("````js\nconst s = `a ``` b`;\n````");
    expect(markdownToDocument(documentToMarkdown(doc))).toEqual(doc);
  });
});
