import type { Block, LeafBlock, LessonDocument } from "./blocks";

/**
 * Serialises a block document back to the Markdown dialect read by
 * markdownToDocument, so the CMS can offer a source view and content can be
 * exported. Inline text is already stored in Markdown form.
 */
export function documentToMarkdown(doc: LessonDocument): string {
  return doc.blocks.map(blockToMarkdown).join("\n\n") + "\n";
}

function fence(code: string): string {
  const longest = Math.max(2, ...(code.match(/`+/g) ?? []).map((m) => m.length));
  return "`".repeat(longest + 1);
}

function leafToMarkdown(block: LeafBlock): string {
  switch (block.type) {
    case "heading":
      return `${block.level === 2 ? "##" : "###"} ${block.text} {#${block.id}}`;
    case "paragraph":
      return block.text;
    case "list":
      return block.items.map((item, i) => `${block.ordered ? `${i + 1}.` : "-"} ${item}`).join("\n");
    case "code": {
      const f = fence(block.code);
      const meta = [block.filename ? `title="${block.filename}"` : "", block.runnable ? "runnable" : ""]
        .filter(Boolean)
        .join(" ");
      return `${f}${block.language}${meta ? ` ${meta}` : ""}\n${block.code}\n${f}`;
    }
    case "callout":
      return `:::${block.tone}${block.title ? `[${block.title}]` : ""}\n${block.text}\n:::`;
    case "table": {
      const row = (cells: string[]) => `| ${cells.map((c) => c.replace(/\|/g, "\\|")).join(" | ")} |`;
      return [row(block.headers), row(block.headers.map(() => "---")), ...block.rows.map(row)].join("\n");
    }
    case "visualization":
      return `::visualization{id="${block.id}"${block.scenario ? ` scenario="${block.scenario}"` : ""}}`;
    case "exercise":
      return `::exercise{slug="${block.slug}"}`;
    case "knowledgeCheck":
      return "::knowledge-check";
  }
}

function blockToMarkdown(block: Block): string {
  if (block.type === "layers") {
    return [
      ":::beginner",
      block.beginner.map(leafToMarkdown).join("\n\n"),
      ":::",
      "",
      ":::deep",
      block.deep.map(leafToMarkdown).join("\n\n"),
      ":::",
    ].join("\n");
  }
  return leafToMarkdown(block);
}
