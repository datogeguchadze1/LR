import Link from "next/link";
import type { ReactNode } from "react";
import { parseInline, type InlineNode } from "./inline";

function renderNodes(nodes: InlineNode[], keyPrefix: string): ReactNode[] {
  return nodes.map((node, index) => {
    const key = `${keyPrefix}-${index}`;
    switch (node.kind) {
      case "text":
        return node.value;
      case "code":
        return (
          <code
            key={key}
            className="rounded-sm border border-code-border bg-code px-1 py-px text-[0.875em] wrap-break-word text-fg"
          >
            {node.value}
          </code>
        );
      case "strong":
        return (
          <strong key={key} className="font-semibold text-fg">
            {renderNodes(node.children, key)}
          </strong>
        );
      case "em":
        return <em key={key}>{renderNodes(node.children, key)}</em>;
      case "link": {
        const external = node.href.startsWith("https://");
        const className =
          "font-medium text-accent underline decoration-accent/30 underline-offset-2 hover:decoration-accent";
        return external ? (
          <a key={key} href={node.href} className={className} target="_blank" rel="noreferrer noopener">
            {renderNodes(node.children, key)}
          </a>
        ) : (
          <Link key={key} href={node.href} className={className}>
            {renderNodes(node.children, key)}
          </Link>
        );
      }
    }
  });
}

/** Renders the inline Markdown subset as React elements (no HTML injection). */
export function Inline({ text }: { text: string }) {
  return <>{renderNodes(parseInline(text), "i")}</>;
}
