/**
 * Parser for the inline Markdown subset used in lesson text:
 * `code`, **strong**, *emphasis*, [label](https://url or /path).
 * Produces a tree; rendering never uses raw HTML.
 */

export type InlineNode =
  | { kind: "text"; value: string }
  | { kind: "code"; value: string }
  | { kind: "strong"; children: InlineNode[] }
  | { kind: "em"; children: InlineNode[] }
  | { kind: "link"; href: string; children: InlineNode[] };

const SAFE_HREF = /^(https:\/\/|\/(?!\/)|#)/;

export function parseInline(source: string): InlineNode[] {
  const nodes: InlineNode[] = [];
  let buffer = "";
  let i = 0;

  const flush = () => {
    if (buffer) nodes.push({ kind: "text", value: buffer });
    buffer = "";
  };

  while (i < source.length) {
    const ch = source[i];

    if (ch === "\\" && i + 1 < source.length) {
      buffer += source[i + 1];
      i += 2;
      continue;
    }

    if (ch === "`") {
      const end = source.indexOf("`", i + 1);
      if (end > i) {
        flush();
        nodes.push({ kind: "code", value: source.slice(i + 1, end) });
        i = end + 1;
        continue;
      }
    }

    if (source.startsWith("**", i)) {
      const end = source.indexOf("**", i + 2);
      if (end > i + 2) {
        flush();
        nodes.push({ kind: "strong", children: parseInline(source.slice(i + 2, end)) });
        i = end + 2;
        continue;
      }
    }

    if (ch === "*" && source[i + 1] !== " ") {
      const end = source.indexOf("*", i + 1);
      if (end > i + 1 && source[end - 1] !== " ") {
        flush();
        nodes.push({ kind: "em", children: parseInline(source.slice(i + 1, end)) });
        i = end + 1;
        continue;
      }
    }

    if (ch === "[") {
      const close = findClosingBracket(source, i);
      if (close > i && source[close + 1] === "(") {
        const paren = source.indexOf(")", close + 2);
        const href = paren > close ? source.slice(close + 2, paren).trim() : "";
        if (paren > close && SAFE_HREF.test(href)) {
          flush();
          nodes.push({ kind: "link", href, children: parseInline(source.slice(i + 1, close)) });
          i = paren + 1;
          continue;
        }
      }
    }

    buffer += ch;
    i += 1;
  }
  flush();
  return nodes;
}

function findClosingBracket(source: string, open: number): number {
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === "\\") {
      i++;
      continue;
    }
    if (source[i] === "[") depth++;
    if (source[i] === "]") {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}
