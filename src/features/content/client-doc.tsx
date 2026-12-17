"use client";

import type { Block, LessonDocument } from "./blocks";
import { Inline } from "./inline-render";

/**
 * Client-side renderer for short documents returned after an interaction
 * (solution explanations). Code is shown without server highlighting.
 */
export function ClientDoc({ doc }: { doc: LessonDocument }) {
  const render = (block: Block, i: number) => {
    switch (block.type) {
      case "paragraph":
        return (
          <p key={i} className="my-3">
            <Inline text={block.text} />
          </p>
        );
      case "heading":
        return (
          <p key={i} className="mt-4 mb-2 font-semibold">
            <Inline text={block.text} />
          </p>
        );
      case "list":
        return (
          <ul key={i} className="my-3 list-disc space-y-1 pl-5">
            {block.items.map((item, j) => (
              <li key={j}>
                <Inline text={item} />
              </li>
            ))}
          </ul>
        );
      case "code":
        return (
          <pre
            key={i}
            className="my-3 overflow-x-auto rounded-md border border-code-border bg-code p-3 font-mono text-xs"
          >
            {block.code}
          </pre>
        );
      case "callout":
        return (
          <div key={i} className="my-3 rounded-md border border-border bg-surface px-3 py-2">
            <Inline text={block.text} />
          </div>
        );
      case "layers":
        return <div key={i}>{[...block.beginner, ...block.deep].map(render)}</div>;
      default:
        return null;
    }
  };
  return <>{doc.blocks.map(render)}</>;
}
