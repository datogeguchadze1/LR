import { z } from "zod";

/**
 * The lesson document format. Stored as JSON in lesson_translations.body and
 * produced by the Markdown importer and the CMS editor. Inline text uses a small,
 * safe subset of Markdown: `code`, **strong**, *emphasis*, [link](https://...).
 */

export const codeLanguages = [
  "js",
  "ts",
  "jsx",
  "tsx",
  "html",
  "css",
  "json",
  "bash",
  "python",
  "csharp",
  "sql",
  "text",
] as const;
export type CodeLanguage = (typeof codeLanguages)[number];

export const visualizationIds = [
  "event-loop",
  "call-stack",
  "closures",
  "prototype-chain",
  "dom-tree",
  "heap-stack",
  "garbage-collection",
  "sorting",
  "binary-search",
  "recursion",
  "tree-traversal",
  "graph-traversal",
  "dynamic-programming",
] as const;
export type VisualizationId = (typeof visualizationIds)[number];

const text = z.string().max(20_000);

const headingBlock = z.object({
  type: z.literal("heading"),
  level: z.union([z.literal(2), z.literal(3)]),
  text: z.string().min(1).max(200),
  id: z.string().regex(/^[a-z0-9-]{1,80}$/),
});
const paragraphBlock = z.object({ type: z.literal("paragraph"), text });
const listBlock = z.object({
  type: z.literal("list"),
  ordered: z.boolean(),
  items: z.array(text).min(1).max(100),
});
const codeBlock = z.object({
  type: z.literal("code"),
  language: z.enum(codeLanguages),
  code: z.string().max(50_000),
  filename: z.string().max(120).optional(),
  runnable: z.boolean().optional(),
});
const calloutBlock = z.object({
  type: z.literal("callout"),
  tone: z.enum(["note", "tip", "warning", "mistake", "version"]),
  title: z.string().max(200).optional(),
  text,
});
const tableBlock = z.object({
  type: z.literal("table"),
  headers: z.array(z.string().max(500)).min(1).max(12),
  rows: z.array(z.array(z.string().max(2000))).max(200),
});
const visualizationBlock = z.object({
  type: z.literal("visualization"),
  id: z.enum(visualizationIds),
  scenario: z
    .string()
    .regex(/^[a-z0-9-]{1,60}$/)
    .optional(),
});
const exerciseBlock = z.object({ type: z.literal("exercise"), slug: z.string().regex(/^[a-z0-9-]{1,80}$/) });
const knowledgeCheckBlock = z.object({ type: z.literal("knowledgeCheck") });

const leafBlock = z.discriminatedUnion("type", [
  headingBlock,
  paragraphBlock,
  listBlock,
  codeBlock,
  calloutBlock,
  tableBlock,
  visualizationBlock,
  exerciseBlock,
  knowledgeCheckBlock,
]);
export type LeafBlock = z.infer<typeof leafBlock>;

const layersBlock = z.object({
  type: z.literal("layers"),
  beginner: z.array(leafBlock).max(200),
  deep: z.array(leafBlock).max(200),
});

export const block = z.union([leafBlock, layersBlock]);
export type Block = z.infer<typeof block>;

export const document = z.object({ blocks: z.array(block).max(500) });
export type LessonDocument = z.infer<typeof document>;

/** Plain text for search indexing. */
export function documentToText(doc: LessonDocument): string {
  const parts: string[] = [];
  const visit = (b: Block) => {
    switch (b.type) {
      case "heading":
      case "paragraph":
        parts.push(b.text);
        break;
      case "list":
        parts.push(...b.items);
        break;
      case "code":
        parts.push(b.code);
        break;
      case "callout":
        parts.push(b.title ?? "", b.text);
        break;
      case "table":
        parts.push(...b.headers, ...b.rows.flat());
        break;
      case "layers":
        b.beginner.forEach(visit);
        b.deep.forEach(visit);
        break;
      default:
        break;
    }
  };
  doc.blocks.forEach(visit);
  return parts
    .join("\n")
    .replace(/[*`[\]]|\(https?:[^)]*\)/g, "")
    .slice(0, 200_000);
}

export type DocHeading = { id: string; text: string; level: 2 | 3; layer?: "beginner" | "deep" };

/** Headings for the table of contents, including both explanation layers. */
export function documentHeadings(doc: LessonDocument): DocHeading[] {
  const seen = new Set<string>();
  const out: DocHeading[] = [];
  const push = (b: Block, layer?: "beginner" | "deep") => {
    if (b.type === "heading" && !seen.has(b.id)) {
      seen.add(b.id);
      out.push({ id: b.id, text: b.text, level: b.level, ...(layer ? { layer } : {}) });
    }
  };
  for (const b of doc.blocks) {
    if (b.type === "layers") {
      b.beginner.forEach((x) => push(x, "beginner"));
      b.deep.forEach((x) => push(x, "deep"));
    } else push(b);
  }
  return out;
}

export function slugifyHeading(value: string): string {
  return (
    value
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9\s-]/g, "")
      .trim()
      .replace(/[\s-]+/g, "-")
      .slice(0, 80) || "section"
  );
}

/**
 * Ensures every heading has a valid, unique id (CMS edits can leave them empty
 * or duplicated; non-Latin headings slugify to nothing).
 */
export function normalizeHeadingIds(doc: LessonDocument): LessonDocument {
  const used = new Map<string, number>();
  const fix = <T extends Block>(b: T): T => {
    if (b.type === "layers") {
      return { ...b, beginner: b.beginner.map(fix), deep: b.deep.map(fix) };
    }
    if (b.type !== "heading") return b;
    const base = /^[a-z0-9-]{1,80}$/.test(b.id) ? b.id : slugifyHeading(b.text);
    const n = used.get(base) ?? 0;
    used.set(base, n + 1);
    return { ...b, id: n === 0 ? base : `${base}-${n + 1}`.slice(0, 80) };
  };
  return { blocks: doc.blocks.map(fix) };
}
