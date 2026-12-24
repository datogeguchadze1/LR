import type { Nodes, PhrasingContent, RootContent } from "mdast";
import type { ContainerDirective, LeafDirective, TextDirective } from "mdast-util-directive";
import { directiveFromMarkdown } from "mdast-util-directive";
import { fromMarkdown } from "mdast-util-from-markdown";
import { gfmFromMarkdown } from "mdast-util-gfm";
import { directive } from "micromark-extension-directive";
import { gfm } from "micromark-extension-gfm";
import { implementedVisualizations } from "./visualizations/ids";
import {
  codeLanguages,
  document,
  slugifyHeading,
  visualizationIds,
  type Block,
  type CodeLanguage,
  type LeafBlock,
  type LessonDocument,
} from "./blocks";

/**
 * Converts lesson Markdown into the block document format.
 *
 * Supported beyond CommonMark + GFM tables:
 *   :::beginner ... :::           followed by :::deep ... :::  -> a two-layer explanation
 *   :::note[Title] ... :::        also tip, warning, mistake, version -> callout
 *   ::visualization{id="event-loop" scenario="basic"}
 *   ::exercise{slug="closures-counter"}
 *   ::knowledge-check
 *   ```js title="counter.js" runnable
 *   ## Heading {#custom-id}
 */
export function markdownToDocument(markdown: string): LessonDocument {
  const tree = fromMarkdown(markdown, {
    extensions: [gfm(), directive()],
    mdastExtensions: [gfmFromMarkdown(), directiveFromMarkdown()],
  });
  const ids = new Map<string, number>();
  const blocks = convertChildren(tree.children, ids, true) as Block[];
  return document.parse({ blocks });
}

const LANGUAGE_ALIASES: Record<string, CodeLanguage> = {
  javascript: "js",
  mjs: "js",
  cjs: "js",
  typescript: "ts",
  py: "python",
  cs: "csharp",
  postgresql: "sql",
  sh: "bash",
  shell: "bash",
  console: "bash",
  txt: "text",
  plaintext: "text",
};

const CALLOUTS = ["note", "tip", "warning", "mistake", "version"] as const;

function convertChildren(
  nodes: RootContent[],
  ids: Map<string, number>,
  allowLayers: boolean,
): (Block | LeafBlock)[] {
  const out: (Block | LeafBlock)[] = [];
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    if (node.type === "containerDirective" && node.name === "beginner") {
      if (!allowLayers) throw new Error("Layers cannot be nested");
      const next = nodes.slice(i + 1).find((n) => n.type !== "html");
      if (!next || next.type !== "containerDirective" || next.name !== "deep") {
        throw new Error(":::beginner must be followed by :::deep");
      }
      out.push({
        type: "layers",
        beginner: convertChildren(node.children, ids, false) as LeafBlock[],
        deep: convertChildren(next.children, ids, false) as LeafBlock[],
      });
      i = nodes.indexOf(next);
      continue;
    }
    const converted = convertNode(node, ids);
    if (converted) out.push(converted);
  }
  return out;
}

function convertNode(node: RootContent, ids: Map<string, number>): LeafBlock | null {
  switch (node.type) {
    case "heading": {
      const raw = inline(node.children);
      const custom = raw.match(/\s*\{#([a-z0-9-]+)\}\s*$/);
      const text = custom ? raw.slice(0, custom.index).trim() : raw.trim();
      const base = custom?.[1] ?? slugifyHeading(plain(node.children));
      const count = ids.get(base) ?? 0;
      ids.set(base, count + 1);
      return {
        type: "heading",
        level: node.depth <= 2 ? 2 : 3,
        text,
        id: count === 0 ? base : `${base}-${count + 1}`,
      };
    }
    case "paragraph":
      return { type: "paragraph", text: inline(node.children).trim() };
    case "list":
      return {
        type: "list",
        ordered: Boolean(node.ordered),
        items: node.children.map((item) =>
          item.children
            .map((child) => (child.type === "paragraph" ? inline(child.children) : ""))
            .filter(Boolean)
            .join(" ")
            .trim(),
        ),
      };
    case "code": {
      const lang = (node.lang ?? "text").toLowerCase();
      const language = (codeLanguages as readonly string[]).includes(lang)
        ? (lang as CodeLanguage)
        : (LANGUAGE_ALIASES[lang] ?? "text");
      const meta = node.meta ?? "";
      const filename = meta.match(/title="([^"]+)"/)?.[1];
      return {
        type: "code",
        language,
        code: node.value,
        ...(filename ? { filename } : {}),
        ...(/\brunnable\b/.test(meta) ? { runnable: true } : {}),
      };
    }
    case "table":
      return {
        type: "table",
        headers: node.children[0]?.children.map((cell) => inline(cell.children).trim()) ?? [],
        rows: node.children.slice(1).map((row) => row.children.map((cell) => inline(cell.children).trim())),
      };
    case "containerDirective":
      return convertContainer(node);
    case "leafDirective":
      return convertLeaf(node);
    case "thematicBreak":
    case "html":
    case "definition":
      return null;
    default:
      throw new Error(`Unsupported Markdown node: ${node.type}`);
  }
}

function convertContainer(node: ContainerDirective): LeafBlock {
  if (!(CALLOUTS as readonly string[]).includes(node.name)) {
    throw new Error(`Unknown container directive :::${node.name}`);
  }
  const label = node.children.find(
    (c) => c.type === "paragraph" && (c.data as { directiveLabel?: boolean } | undefined)?.directiveLabel,
  );
  const body = node.children.filter((c) => c !== label);
  const text = body
    .map((c) => {
      if (c.type === "paragraph") return inline(c.children).trim();
      if (c.type === "list")
        return c.children
          .map(
            (li) =>
              `- ${li.children.map((p) => (p.type === "paragraph" ? inline(p.children) : "")).join(" ")}`,
          )
          .join("\n");
      throw new Error(`Callouts may contain paragraphs and lists only (found ${c.type})`);
    })
    .join("\n\n");
  return {
    type: "callout",
    tone: node.name as (typeof CALLOUTS)[number],
    ...(label && label.type === "paragraph" ? { title: inline(label.children).trim() } : {}),
    text,
  };
}

function convertLeaf(node: LeafDirective): LeafBlock {
  const attrs = node.attributes ?? {};
  switch (node.name) {
    case "visualization": {
      const id = attrs.id ?? "";
      if (!(visualizationIds as readonly string[]).includes(id))
        throw new Error(`Unknown visualization "${id}"`);
      if (!(implementedVisualizations as readonly string[]).includes(id)) {
        throw new Error(`Visualization "${id}" is not implemented yet`);
      }
      return {
        type: "visualization",
        id: id as (typeof visualizationIds)[number],
        ...(attrs.scenario ? { scenario: attrs.scenario } : {}),
      };
    }
    case "exercise":
      if (!attrs.slug) throw new Error("::exercise needs a slug");
      return { type: "exercise", slug: attrs.slug };
    case "knowledge-check":
      return { type: "knowledgeCheck" };
    default:
      throw new Error(`Unknown directive ::${node.name}`);
  }
}

const ESCAPE = /([\\`*[\]])/g;

/** Serialises phrasing content back to the inline subset understood by parseInline. */
function inline(children: PhrasingContent[]): string {
  return children
    .map((child): string => {
      switch (child.type) {
        case "text":
          return child.value.replace(ESCAPE, "\\$1");
        case "inlineCode":
          if (child.value.includes("`")) throw new Error("Inline code cannot contain backticks");
          return `\`${child.value}\``;
        case "strong":
          return `**${inline(child.children)}**`;
        case "emphasis":
          return `*${inline(child.children)}*`;
        case "link":
          return `[${inline(child.children)}](${child.url})`;
        case "break":
          return " ";
        case "textDirective":
          return `:${(child as TextDirective).name}${inline((child as TextDirective).children)}`;
        default:
          throw new Error(`Unsupported inline node: ${child.type}`);
      }
    })
    .join("");
}

function plain(children: PhrasingContent[]): string {
  return children
    .map((c) => ("value" in c ? c.value : "children" in c ? plain(c.children as PhrasingContent[]) : ""))
    .join("");
}

export type { Nodes };
