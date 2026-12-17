import { describe, expect, it } from "vitest";
import { documentHeadings, documentToText } from "@/features/content/blocks";
import { markdownToDocument } from "@/features/content/markdown";

describe("markdownToDocument", () => {
  it("converts headings, paragraphs, lists and code", () => {
    const doc = markdownToDocument(
      [
        "## What is a closure",
        "A function plus its **lexical environment**.",
        "- first `item`",
        "- second",
        '```javascript title="counter.js" runnable',
        "const x = 1;",
        "```",
      ].join("\n"),
    );
    expect(doc.blocks).toEqual([
      { type: "heading", level: 2, text: "What is a closure", id: "what-is-a-closure" },
      { type: "paragraph", text: "A function plus its **lexical environment**." },
      { type: "list", ordered: false, items: ["first `item`", "second"] },
      { type: "code", language: "js", code: "const x = 1;", filename: "counter.js", runnable: true },
    ]);
  });

  it("pairs beginner and deep layers", () => {
    const doc = markdownToDocument(":::beginner\nSimple.\n:::\n\n:::deep\nDetailed.\n:::");
    expect(doc.blocks).toEqual([
      {
        type: "layers",
        beginner: [{ type: "paragraph", text: "Simple." }],
        deep: [{ type: "paragraph", text: "Detailed." }],
      },
    ]);
  });

  it("requires a deep layer after a beginner layer", () => {
    expect(() => markdownToDocument(":::beginner\nOnly.\n:::")).toThrow(/followed by :::deep/);
  });

  it("converts callouts with titles and leaf directives", () => {
    const doc = markdownToDocument(
      ':::warning[Common mistake]\nDo not use `var`.\n:::\n\n::visualization{id="closures" scenario="basic"}\n\n::exercise{slug="make-counter"}\n\n::knowledge-check',
    );
    expect(doc.blocks).toEqual([
      { type: "callout", tone: "warning", title: "Common mistake", text: "Do not use `var`." },
      { type: "visualization", id: "closures", scenario: "basic" },
      { type: "exercise", slug: "make-counter" },
      { type: "knowledgeCheck" },
    ]);
  });

  it("rejects unknown visualizations", () => {
    expect(() => markdownToDocument('::visualization{id="nope"}')).toThrow(/Unknown visualization/);
    expect(() => markdownToDocument('::visualization{id="dynamic-programming"}')).toThrow(/not implemented/);
  });

  it("supports custom heading ids and keeps ids unique", () => {
    const doc = markdownToDocument("## კლოჟერები {#closures}\n\n## Same\n\n## Same");
    expect(documentHeadings(doc).map((h) => h.id)).toEqual(["closures", "same", "same-2"]);
    expect(documentHeadings(doc)[0].text).toBe("კლოჟერები");
  });

  it("escapes literal markup characters in text", () => {
    const doc = markdownToDocument("2 \\* 3 and a\\[0\\]");
    expect(doc.blocks[0]).toEqual({ type: "paragraph", text: "2 \\* 3 and a\\[0\\]" });
  });

  it("converts tables", () => {
    const doc = markdownToDocument("| Kw | Scope |\n| --- | --- |\n| `let` | block |");
    expect(doc.blocks[0]).toEqual({ type: "table", headers: ["Kw", "Scope"], rows: [["`let`", "block"]] });
  });

  it("extracts searchable text", () => {
    const doc = markdownToDocument("## Title\n\nSee [MDN](https://developer.mozilla.org) for `let`.");
    expect(documentToText(doc)).toBe("Title\nSee MDN for let.");
  });
});

describe("normalizeHeadingIds", () => {
  it("fills empty ids and removes duplicates", async () => {
    const { normalizeHeadingIds } = await import("@/features/content/blocks");
    const doc = normalizeHeadingIds({
      blocks: [
        { type: "heading", level: 2, text: "Intro", id: "" as never },
        { type: "heading", level: 2, text: "Intro", id: "intro" },
        { type: "heading", level: 3, text: "ქართული", id: "" as never },
      ],
    });
    expect(doc.blocks.map((b) => (b.type === "heading" ? b.id : ""))).toEqual([
      "intro",
      "intro-2",
      "section",
    ]);
  });
});
