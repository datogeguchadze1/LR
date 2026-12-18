"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { codeLanguages, type Block, type LeafBlock } from "@/features/content/blocks";
import { implementedVisualizations } from "@/features/content/visualizations/ids";
import { useI18n } from "@/lib/i18n/client";

type BlockType = Block["type"];

function emptyBlock(type: BlockType): Block {
  switch (type) {
    case "heading":
      return { type, level: 2, text: "", id: "section" };
    case "paragraph":
      return { type, text: "" };
    case "list":
      return { type, ordered: false, items: [""] };
    case "code":
      return { type, language: "js", code: "" };
    case "callout":
      return { type, tone: "note", text: "" };
    case "table":
      return { type, headers: ["A", "B"], rows: [["", ""]] };
    case "layers":
      return { type, beginner: [], deep: [] };
    case "visualization":
      return { type, id: implementedVisualizations[0] };
    case "exercise":
      return { type, slug: "exercise" };
    case "knowledgeCheck":
      return { type };
  }
}

function LeafFields({
  block,
  onChange,
  exerciseSlugs,
}: {
  block: LeafBlock;
  onChange: (b: LeafBlock) => void;
  exerciseSlugs: string[];
}) {
  const { t } = useI18n();
  const l = t.admin.lesson;
  switch (block.type) {
    case "heading":
      return (
        <div className="grid gap-3 sm:grid-cols-[6rem_1fr_12rem]">
          <Field label={l.headingLevel}>
            {(p) => (
              <Select
                {...p}
                value={block.level}
                onChange={(e) => onChange({ ...block, level: Number(e.target.value) as 2 | 3 })}
              >
                <option value={2}>H2</option>
                <option value={3}>H3</option>
              </Select>
            )}
          </Field>
          <Field label={l.text}>
            {(p) => (
              <Input
                {...p}
                value={block.text}
                onChange={(e) => onChange({ ...block, text: e.target.value })}
              />
            )}
          </Field>
          <Field label={l.headingId}>
            {(p) => (
              <Input
                {...p}
                value={block.id}
                className="font-mono"
                onChange={(e) => onChange({ ...block, id: e.target.value as typeof block.id })}
              />
            )}
          </Field>
        </div>
      );
    case "paragraph":
      return (
        <Field label={l.text} description={l.inlineHelp}>
          {(p) => (
            <Textarea
              {...p}
              value={block.text}
              rows={Math.max(3, block.text.split("\n").length + 1)}
              onChange={(e) => onChange({ ...block, text: e.target.value })}
            />
          )}
        </Field>
      );
    case "list":
      return (
        <div className="space-y-2">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="accent-[var(--accent)]"
              checked={block.ordered}
              onChange={(e) => onChange({ ...block, ordered: e.target.checked })}
            />
            {l.ordered}
          </label>
          <Field label={l.items} description={l.inlineHelp}>
            {(p) => (
              <Textarea
                {...p}
                value={block.items.join("\n")}
                rows={Math.max(3, block.items.length + 1)}
                onChange={(e) => onChange({ ...block, items: e.target.value.split("\n") })}
              />
            )}
          </Field>
        </div>
      );
    case "code":
      return (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-[10rem_1fr_auto] sm:items-end">
            <Field label={l.codeLanguage}>
              {(p) => (
                <Select
                  {...p}
                  value={block.language}
                  onChange={(e) => onChange({ ...block, language: e.target.value as typeof block.language })}
                >
                  {codeLanguages.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label={l.filename}>
              {(p) => (
                <Input
                  {...p}
                  value={block.filename ?? ""}
                  className="font-mono"
                  onChange={(e) => onChange({ ...block, filename: e.target.value || undefined })}
                />
              )}
            </Field>
            <label className="flex h-10 items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="accent-[var(--accent)]"
                checked={Boolean(block.runnable)}
                onChange={(e) => onChange({ ...block, runnable: e.target.checked || undefined })}
              />
              {l.runnable}
            </label>
          </div>
          <textarea
            aria-label={t.admin.lesson.blockTypes.code}
            value={block.code}
            spellCheck={false}
            rows={Math.max(4, block.code.split("\n").length + 1)}
            onChange={(e) => onChange({ ...block, code: e.target.value })}
            className="block w-full rounded-md border border-code-border bg-code px-3 py-2 font-mono text-[0.8125rem] leading-6 text-fg outline-none focus-visible:border-accent"
          />
        </div>
      );
    case "callout":
      return (
        <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
          <Field label={l.tone}>
            {(p) => (
              <Select
                {...p}
                value={block.tone}
                onChange={(e) => onChange({ ...block, tone: e.target.value as typeof block.tone })}
              >
                {(["note", "tip", "warning", "mistake", "version"] as const).map((tone) => (
                  <option key={tone} value={tone}>
                    {tone}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label={l.calloutTitle}>
            {(p) => (
              <Input
                {...p}
                value={block.title ?? ""}
                onChange={(e) => onChange({ ...block, title: e.target.value || undefined })}
              />
            )}
          </Field>
          <Field label={l.text} description={l.inlineHelp} className="sm:col-span-2">
            {(p) => (
              <Textarea
                {...p}
                value={block.text}
                onChange={(e) => onChange({ ...block, text: e.target.value })}
              />
            )}
          </Field>
        </div>
      );
    case "table": {
      const text = [block.headers, ...block.rows].map((r) => r.join(" | ")).join("\n");
      return (
        <Field label={t.admin.lesson.blockTypes.table} description={l.tableHelp}>
          {(p) => (
            <Textarea
              {...p}
              value={text}
              rows={block.rows.length + 2}
              className="font-mono"
              onChange={(e) => {
                const lines = e.target.value.split("\n").map((line) => line.split("|").map((c) => c.trim()));
                onChange({ ...block, headers: lines[0] ?? [""], rows: lines.slice(1) });
              }}
            />
          )}
        </Field>
      );
    }
    case "visualization":
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={l.visualizationId}>
            {(p) => (
              <Select
                {...p}
                value={block.id}
                onChange={(e) => onChange({ ...block, id: e.target.value as typeof block.id })}
              >
                {implementedVisualizations.map((id) => (
                  <option key={id} value={id}>
                    {id}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label={l.scenario}>
            {(p) => (
              <Input
                {...p}
                value={block.scenario ?? ""}
                className="font-mono"
                onChange={(e) => onChange({ ...block, scenario: e.target.value || undefined })}
              />
            )}
          </Field>
        </div>
      );
    case "exercise":
      return (
        <Field label={l.exerciseSlug}>
          {(p) => (
            <Select {...p} value={block.slug} onChange={(e) => onChange({ ...block, slug: e.target.value })}>
              {!exerciseSlugs.includes(block.slug) ? <option value={block.slug}>{block.slug}</option> : null}
              {exerciseSlugs.map((slug) => (
                <option key={slug} value={slug}>
                  {slug}
                </option>
              ))}
            </Select>
          )}
        </Field>
      );
    case "knowledgeCheck":
      return null;
  }
}

export function BlockListEditor({
  blocks,
  onChange,
  allowLayers,
  exerciseSlugs,
}: {
  blocks: Block[];
  onChange: (blocks: Block[]) => void;
  allowLayers: boolean;
  exerciseSlugs: string[];
}) {
  const { t } = useI18n();
  const l = t.admin.lesson;
  const [newType, setNewType] = useState<BlockType>("paragraph");
  const types = (Object.keys(l.blockTypes) as BlockType[]).filter((type) => allowLayers || type !== "layers");
  const icon =
    "inline-flex size-7 items-center justify-center rounded-md text-subtle hover:bg-surface-2 hover:text-fg disabled:opacity-30";

  const update = (index: number, block: Block) => onChange(blocks.map((b, i) => (i === index ? block : b)));
  const move = (index: number, delta: number) => {
    const next = [...blocks];
    const [item] = next.splice(index, 1);
    next.splice(index + delta, 0, item);
    onChange(next);
  };

  return (
    <div className="space-y-3">
      {blocks.length === 0 ? <p className="text-sm text-subtle">{l.emptyLayer}</p> : null}
      {blocks.map((block, index) => (
        <div key={index} className="rounded-lg border border-border bg-bg">
          <div className="flex items-center gap-1 border-b border-border bg-surface px-3 py-1.5">
            <span className="flex-1 text-xs font-semibold text-subtle">{l.blockTypes[block.type]}</span>
            <button
              type="button"
              className={icon}
              disabled={index === 0}
              onClick={() => move(index, -1)}
              aria-label={l.moveBlockUp}
              title={l.moveBlockUp}
            >
              <ArrowUp className="size-3.5" aria-hidden />
            </button>
            <button
              type="button"
              className={icon}
              disabled={index === blocks.length - 1}
              onClick={() => move(index, 1)}
              aria-label={l.moveBlockDown}
              title={l.moveBlockDown}
            >
              <ArrowDown className="size-3.5" aria-hidden />
            </button>
            <button
              type="button"
              className={`${icon} hover:text-danger`}
              onClick={() => onChange(blocks.filter((_, i) => i !== index))}
              aria-label={l.removeBlock}
              title={l.removeBlock}
            >
              <Trash2 className="size-3.5" aria-hidden />
            </button>
          </div>
          <div className="p-3">
            {block.type === "layers" ? (
              <div className="grid gap-4 lg:grid-cols-2">
                <div>
                  <p className="mb-2 text-sm font-semibold">{l.beginnerLayer}</p>
                  <BlockListEditor
                    blocks={block.beginner}
                    allowLayers={false}
                    exerciseSlugs={exerciseSlugs}
                    onChange={(beginner) => update(index, { ...block, beginner: beginner as LeafBlock[] })}
                  />
                </div>
                <div>
                  <p className="mb-2 text-sm font-semibold">{l.deepLayer}</p>
                  <BlockListEditor
                    blocks={block.deep}
                    allowLayers={false}
                    exerciseSlugs={exerciseSlugs}
                    onChange={(deep) => update(index, { ...block, deep: deep as LeafBlock[] })}
                  />
                </div>
              </div>
            ) : (
              <LeafFields block={block} onChange={(b) => update(index, b)} exerciseSlugs={exerciseSlugs} />
            )}
          </div>
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label={l.addBlock}
          value={newType}
          onChange={(e) => setNewType(e.target.value as BlockType)}
          className="h-8 max-w-full rounded-md border border-border bg-bg px-2 text-sm"
        >
          {types.map((type) => (
            <option key={type} value={type}>
              {l.blockTypes[type]}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => onChange([...blocks, emptyBlock(newType)])}
          className="inline-flex h-8 items-center gap-1 rounded-md border border-border-strong px-2.5 text-sm font-medium hover:bg-surface-2"
        >
          <Plus className="size-3.5" aria-hidden />
          {l.addBlock}
        </button>
      </div>
    </div>
  );
}
