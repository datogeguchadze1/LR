import { clsx } from "clsx";
import { AlertTriangle, History, Info, Lightbulb, XCircle } from "lucide-react";
import type { ReactNode } from "react";
import type { Block, LeafBlock, LessonDocument } from "./blocks";
import { CodeBlock } from "./code-block";
import { highlight } from "./highlight";
import { Inline } from "./inline-render";
import { LayerTabs } from "./layer-tabs";
import { Visualization } from "./visualizations/registry";

export type RenderSlots = {
  exercise?: (slug: string) => ReactNode;
  knowledgeCheck?: ReactNode;
  defaultLayer?: "beginner" | "deep";
};

const calloutStyles = {
  note: { Icon: Info, className: "border-accent/40 bg-accent-soft/50", icon: "text-accent" },
  tip: { Icon: Lightbulb, className: "border-success/40 bg-success-soft/60", icon: "text-success" },
  warning: { Icon: AlertTriangle, className: "border-warning/40 bg-warning-soft/60", icon: "text-warning" },
  mistake: { Icon: XCircle, className: "border-danger/30 bg-danger-soft/50", icon: "text-danger" },
  version: { Icon: History, className: "border-border-strong bg-surface", icon: "text-muted" },
} as const;

function Paragraphs({ text }: { text: string }) {
  return (
    <>
      {text.split(/\n{2,}/).map((para, i) =>
        para.startsWith("- ") ? (
          <ul key={i} className="my-2 list-disc space-y-1 pl-5">
            {para.split("\n").map((line, j) => (
              <li key={j}>
                <Inline text={line.replace(/^- /, "")} />
              </li>
            ))}
          </ul>
        ) : (
          <p key={i} className="my-2 first:mt-0 last:mb-0">
            <Inline text={para} />
          </p>
        ),
      )}
    </>
  );
}

async function Leaf({ block, slots }: { block: LeafBlock; slots: RenderSlots }) {
  switch (block.type) {
    case "heading": {
      const Tag = block.level === 2 ? "h2" : "h3";
      return (
        <Tag
          id={block.id}
          className={clsx(
            "group scroll-mt-20 font-semibold tracking-[-0.01em] text-fg",
            block.level === 2 ? "mt-12 mb-4 text-[1.375rem]" : "mt-8 mb-3 text-lg",
          )}
        >
          <Inline text={block.text} />
          <a
            href={`#${block.id}`}
            className="ml-2 text-subtle opacity-0 group-hover:opacity-100 focus:opacity-100"
            aria-hidden
            tabIndex={-1}
          >
            #
          </a>
        </Tag>
      );
    }
    case "paragraph":
      return (
        <p className="my-4">
          <Inline text={block.text} />
        </p>
      );
    case "list": {
      const Tag = block.ordered ? "ol" : "ul";
      return (
        <Tag className={clsx("my-4 space-y-1.5 pl-6", block.ordered ? "list-decimal" : "list-disc")}>
          {block.items.map((item, i) => (
            <li key={i} className="pl-1 marker:text-subtle">
              <Inline text={item} />
            </li>
          ))}
        </Tag>
      );
    }
    case "code":
      return (
        <CodeBlock
          html={await highlight(block.code, block.language)}
          code={block.code}
          filename={block.filename}
          language={block.language}
          runnable={
            block.runnable && ["js", "ts", "jsx", "python", "csharp", "sql", "text"].includes(block.language)
          }
        />
      );
    case "callout": {
      const style = calloutStyles[block.tone];
      return (
        <aside
          className={clsx("my-6 flex gap-3 rounded-lg border px-4 py-3.5 text-[0.9375rem]", style.className)}
        >
          <style.Icon className={clsx("mt-1 size-4 shrink-0", style.icon)} aria-hidden />
          <div className="min-w-0">
            {block.title ? (
              <p className="mb-1 font-semibold text-fg">
                <Inline text={block.title} />
              </p>
            ) : null}
            <Paragraphs text={block.text} />
          </div>
        </aside>
      );
    }
    case "table":
      return (
        <div className="my-6 overflow-x-auto rounded-lg border border-border">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-surface">
              <tr>
                {block.headers.map((h, i) => (
                  <th key={i} scope="col" className="border-b border-border px-3 py-2 font-semibold">
                    <Inline text={h} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, i) => (
                <tr key={i} className="border-b border-border last:border-0">
                  {row.map((cell, j) => (
                    <td key={j} className="px-3 py-2 align-top">
                      <Inline text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "visualization":
      return <Visualization id={block.id} scenario={block.scenario} />;
    case "exercise":
      return <>{slots.exercise?.(block.slug) ?? null}</>;
    case "knowledgeCheck":
      return <>{slots.knowledgeCheck ?? null}</>;
  }
}

async function Blocks({ blocks, slots }: { blocks: LeafBlock[]; slots: RenderSlots }) {
  return (
    <>
      {blocks.map((block, i) => (
        <Leaf key={i} block={block} slots={slots} />
      ))}
    </>
  );
}

export async function BlockRenderer({ doc, slots = {} }: { doc: LessonDocument; slots?: RenderSlots }) {
  return (
    <>
      {doc.blocks.map((block: Block, i) =>
        block.type === "layers" ? (
          <LayerTabs
            key={i}
            initial={slots.defaultLayer ?? "beginner"}
            deepHeadingIds={block.deep.flatMap((b) => (b.type === "heading" ? [b.id] : []))}
            beginner={<Blocks blocks={block.beginner} slots={slots} />}
            deep={<Blocks blocks={block.deep} slots={slots} />}
          />
        ) : (
          <Leaf key={i} block={block} slots={slots} />
        ),
      )}
    </>
  );
}
