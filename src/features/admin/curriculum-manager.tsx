"use client";

import { clsx } from "clsx";
import { ArrowDown, ArrowUp, Eye, EyeOff, FileEdit, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type CSSProperties, useState, useTransition, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Alert, Badge } from "@/components/ui/feedback";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { format } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/client";
import {
  createLesson,
  deleteEntity,
  moveEntity,
  saveDirection,
  saveModule,
  saveTopic,
  setEntityStatus,
  type ContentResult,
} from "./content-actions";

type Status = "draft" | "published" | "archived";
type Texts = { en: string; ka: string };
export type AdminLesson = { id: string; slug: string; title: string; status: Status; hasKa: boolean };
export type AdminTopic = {
  id: string;
  slug: string;
  status: Status;
  title: Texts;
  summary: Texts;
  lessons: AdminLesson[];
};
export type AdminModule = {
  id: string;
  slug: string;
  status: Status;
  title: Texts;
  summary: Texts;
  topics: AdminTopic[];
};
export type AdminDirection = {
  id: string;
  slug: string;
  kind: "core" | "specialization";
  icon: string;
  status: Status;
  title: Texts;
  summary: Texts;
  prerequisites: string[];
  modules: AdminModule[];
};

type Table = "directions" | "modules" | "topics" | "lessons";
type DialogState =
  | { kind: "direction"; item?: AdminDirection }
  | { kind: "module"; parentId: string; item?: AdminModule }
  | { kind: "topic"; parentId: string; item?: AdminTopic }
  | { kind: "lesson"; parentId: string }
  | { kind: "delete"; table: Table; id: string; name: string };

function useErrorText() {
  const { t } = useI18n();
  const errors = t.admin.curriculum.errors;
  return (code: string) =>
    code in errors ? errors[code as keyof typeof errors] : `${errors.generic} (${code})`;
}

function StatusBadge({ status }: { status: Status }) {
  const { t } = useI18n();
  const c = t.admin.curriculum;
  return (
    <Badge tone={status === "published" ? "success" : status === "draft" ? "warning" : "neutral"}>
      {status === "published" ? c.published : status === "draft" ? c.draft : c.archived}
    </Badge>
  );
}

function Row({
  table,
  id,
  status,
  label,
  depth,
  children,
  extra,
  onEdit,
  onDelete,
  run,
}: {
  table: Table;
  id: string;
  status: Status;
  label: ReactNode;
  depth: number;
  children?: ReactNode;
  extra?: ReactNode;
  onEdit?: () => void;
  onDelete: () => void;
  run: (fn: () => Promise<ContentResult<unknown>>) => void;
}) {
  const { t } = useI18n();
  const c = t.admin.curriculum;
  const icon =
    "inline-flex size-7 items-center justify-center rounded-md text-subtle hover:bg-surface-2 hover:text-fg";
  return (
    <li>
      <div
        // On phones the title takes its own line, with the status and actions below it.
        className="group flex items-center gap-x-1 gap-y-1 rounded-md py-1.5 pr-1 pl-[calc(var(--depth)*10px+8px)] hover:bg-surface max-sm:flex-wrap sm:gap-x-2 sm:pl-[calc(var(--depth)*20px+8px)]"
        style={{ "--depth": depth } as CSSProperties}
      >
        <span className="min-w-0 flex-1 truncate text-sm max-sm:basis-full">{label}</span>
        {extra}
        <StatusBadge status={status} />
        <button
          type="button"
          className={icon}
          title={c.moveUp}
          aria-label={`${c.moveUp}: ${id}`}
          onClick={() => run(() => moveEntity(table, id, "up"))}
        >
          <ArrowUp className="size-3.5" aria-hidden />
        </button>
        <button
          type="button"
          className={icon}
          title={c.moveDown}
          aria-label={`${c.moveDown}: ${id}`}
          onClick={() => run(() => moveEntity(table, id, "down"))}
        >
          <ArrowDown className="size-3.5" aria-hidden />
        </button>
        <button
          type="button"
          className={icon}
          title={status === "published" ? c.unpublish : c.publish}
          aria-label={status === "published" ? c.unpublish : c.publish}
          onClick={() =>
            run(() => setEntityStatus(table, id, status === "published" ? "draft" : "published"))
          }
        >
          {status === "published" ? (
            <EyeOff className="size-3.5" aria-hidden />
          ) : (
            <Eye className="size-3.5" aria-hidden />
          )}
        </button>
        {onEdit ? (
          <button type="button" className={icon} title={c.edit} aria-label={c.edit} onClick={onEdit}>
            <Pencil className="size-3.5" aria-hidden />
          </button>
        ) : null}
        <button
          type="button"
          className={clsx(icon, "hover:text-danger")}
          title={c.delete}
          aria-label={c.delete}
          onClick={onDelete}
        >
          <Trash2 className="size-3.5" aria-hidden />
        </button>
      </div>
      {children}
    </li>
  );
}

export function CurriculumManager({ directions }: { directions: AdminDirection[] }) {
  const { t } = useI18n();
  const c = t.admin.curriculum;
  const router = useRouter();
  const errorText = useErrorText();
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  // Form state for entity dialogs.
  const [slug, setSlug] = useState("");
  const [kind, setKind] = useState<"core" | "specialization">("core");
  const [icon, setIcon] = useState("book-open");
  const [title, setTitle] = useState<Texts>({ en: "", ka: "" });
  const [summary, setSummary] = useState<Texts>({ en: "", ka: "" });
  const [prereqs, setPrereqs] = useState<string[]>([]);

  const open = (state: DialogState) => {
    setError(null);
    if (state.kind !== "delete") {
      const item = "item" in state ? state.item : undefined;
      setSlug(item?.slug ?? "");
      setTitle(item?.title ?? { en: "", ka: "" });
      setSummary(item?.summary ?? { en: "", ka: "" });
      if (state.kind === "direction") {
        setKind(state.item?.kind ?? "core");
        setIcon(state.item?.icon ?? "book-open");
        setPrereqs(state.item?.prerequisites ?? []);
      }
    }
    setDialog(state);
  };

  const run = (fn: () => Promise<ContentResult<unknown>>, after?: (data: unknown) => void) =>
    start(async () => {
      const result = await fn();
      if (!result.ok) {
        setError(errorText(result.error));
        return;
      }
      setDialog(null);
      after?.(result.data);
      router.refresh();
    });

  const submit = () => {
    if (!dialog) return;
    if (dialog.kind === "direction") {
      run(() =>
        saveDirection({ id: dialog.item?.id, slug, kind, icon, title, summary, prerequisites: prereqs }),
      );
    } else if (dialog.kind === "module") {
      run(() => saveModule({ id: dialog.item?.id, parentId: dialog.parentId, slug, title, summary }));
    } else if (dialog.kind === "topic") {
      run(() => saveTopic({ id: dialog.item?.id, parentId: dialog.parentId, slug, title, summary }));
    } else if (dialog.kind === "lesson") {
      run(
        () => createLesson({ topicId: dialog.parentId, slug, titleEn: title.en, titleKa: title.ka }),
        (data) => router.push(`/admin/lessons/${(data as { id: string }).id}`),
      );
    } else {
      run(() => deleteEntity(dialog.table, dialog.id));
    }
  };

  const addButton = (label: string, onClick: () => void, depth: number) => (
    <li style={{ paddingLeft: depth * 20 + 8 }}>
      <button
        type="button"
        onClick={onClick}
        className="inline-flex items-center gap-1 py-1 text-xs font-medium text-accent hover:underline"
      >
        <Plus className="size-3.5" aria-hidden />
        {label}
      </button>
    </li>
  );

  const groups = [
    { label: c.core, items: directions.filter((d) => d.kind === "core") },
    { label: c.specialization, items: directions.filter((d) => d.kind === "specialization") },
  ];

  return (
    <div>
      <Button icon={<Plus className="size-4" aria-hidden />} onClick={() => open({ kind: "direction" })}>
        {c.newDirection}
      </Button>
      {error && !dialog ? (
        <Alert tone="danger" className="mt-4">
          {error}
        </Alert>
      ) : null}

      {groups.map((group) => (
        <section key={group.label} className="mt-8">
          <h2 className="text-xs font-semibold tracking-wide text-subtle uppercase">{group.label}</h2>
          <ul className="mt-2 rounded-lg border border-border p-1">
            {group.items.map((d) => (
              <Row
                key={d.id}
                table="directions"
                id={d.id}
                status={d.status}
                depth={0}
                run={(fn) => run(fn)}
                label={<span className="font-semibold">{d.title.en}</span>}
                onEdit={() => open({ kind: "direction", item: d })}
                onDelete={() => open({ kind: "delete", table: "directions", id: d.id, name: d.title.en })}
              >
                <ul>
                  {d.modules.map((m) => (
                    <Row
                      key={m.id}
                      table="modules"
                      id={m.id}
                      status={m.status}
                      depth={1}
                      run={(fn) => run(fn)}
                      label={<span className="font-medium">{m.title.en}</span>}
                      onEdit={() => open({ kind: "module", parentId: d.id, item: m })}
                      onDelete={() => open({ kind: "delete", table: "modules", id: m.id, name: m.title.en })}
                    >
                      <ul>
                        {m.topics.map((tp) => (
                          <Row
                            key={tp.id}
                            table="topics"
                            id={tp.id}
                            status={tp.status}
                            depth={2}
                            run={(fn) => run(fn)}
                            label={tp.title.en}
                            onEdit={() => open({ kind: "topic", parentId: m.id, item: tp })}
                            onDelete={() =>
                              open({ kind: "delete", table: "topics", id: tp.id, name: tp.title.en })
                            }
                          >
                            <ul>
                              {tp.lessons.map((l) => (
                                <Row
                                  key={l.id}
                                  table="lessons"
                                  id={l.id}
                                  status={l.status}
                                  depth={3}
                                  run={(fn) => run(fn)}
                                  label={
                                    <Link
                                      href={`/admin/lessons/${l.id}`}
                                      className="inline-flex items-center gap-1.5 hover:text-accent"
                                    >
                                      <FileEdit className="size-3.5 text-subtle" aria-hidden />
                                      {l.title}
                                    </Link>
                                  }
                                  extra={l.hasKa ? null : <Badge tone="warning">{c.missingKa}</Badge>}
                                  onDelete={() =>
                                    open({ kind: "delete", table: "lessons", id: l.id, name: l.title })
                                  }
                                />
                              ))}
                              {addButton(c.newLesson, () => open({ kind: "lesson", parentId: tp.id }), 4)}
                            </ul>
                          </Row>
                        ))}
                        {addButton(c.newTopic, () => open({ kind: "topic", parentId: m.id }), 3)}
                      </ul>
                    </Row>
                  ))}
                  {addButton(c.newModule, () => open({ kind: "module", parentId: d.id }), 2)}
                </ul>
              </Row>
            ))}
          </ul>
        </section>
      ))}

      <Dialog
        open={dialog !== null}
        onClose={() => setDialog(null)}
        title={
          dialog?.kind === "delete"
            ? c.delete
            : dialog?.kind === "direction"
              ? dialog.item
                ? c.edit
                : c.newDirection
              : dialog?.kind === "module"
                ? dialog.item
                  ? c.edit
                  : c.newModule
                : dialog?.kind === "topic"
                  ? dialog.item
                    ? c.edit
                    : c.newTopic
                  : c.newLesson
        }
        closeLabel={t.common.close}
        className="w-[min(40rem,calc(100vw-2rem))]"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDialog(null)}>
              {t.common.cancel}
            </Button>
            <Button
              variant={dialog?.kind === "delete" ? "danger" : "primary"}
              loading={pending}
              onClick={submit}
            >
              {dialog?.kind === "delete" ? c.delete : t.common.save}
            </Button>
          </>
        }
      >
        {error ? (
          <Alert tone="danger" className="mb-3">
            {error}
          </Alert>
        ) : null}
        {dialog?.kind === "delete" ? (
          <p className="text-sm">{format(c.deleteConfirm, { name: dialog.name })}</p>
        ) : dialog ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={c.slug} description={c.slugHelp}>
              {(p) => (
                <Input {...p} value={slug} onChange={(e) => setSlug(e.target.value)} className="font-mono" />
              )}
            </Field>
            {dialog.kind === "direction" ? (
              <>
                <Field label={c.kind}>
                  {(p) => (
                    <Select
                      {...p}
                      value={kind}
                      onChange={(e) => setKind(e.target.value as "core" | "specialization")}
                    >
                      <option value="core">{c.core}</option>
                      <option value="specialization">{c.specialization}</option>
                    </Select>
                  )}
                </Field>
                <Field label={c.icon}>
                  {(p) => (
                    <Input
                      {...p}
                      value={icon}
                      onChange={(e) => setIcon(e.target.value)}
                      className="font-mono"
                    />
                  )}
                </Field>
              </>
            ) : null}
            <Field label={c.titleEn} className="sm:col-span-2">
              {(p) => (
                <Input
                  {...p}
                  value={title.en}
                  onChange={(e) => setTitle((v) => ({ ...v, en: e.target.value }))}
                />
              )}
            </Field>
            <Field label={c.titleKa} className="sm:col-span-2">
              {(p) => (
                <Input
                  {...p}
                  lang="ka"
                  value={title.ka}
                  onChange={(e) => setTitle((v) => ({ ...v, ka: e.target.value }))}
                />
              )}
            </Field>
            {dialog.kind !== "lesson" ? (
              <>
                <Field label={c.summaryEn} className="sm:col-span-2">
                  {(p) => (
                    <Textarea
                      {...p}
                      value={summary.en}
                      onChange={(e) => setSummary((v) => ({ ...v, en: e.target.value }))}
                    />
                  )}
                </Field>
                <Field label={c.summaryKa} className="sm:col-span-2">
                  {(p) => (
                    <Textarea
                      {...p}
                      lang="ka"
                      value={summary.ka}
                      onChange={(e) => setSummary((v) => ({ ...v, ka: e.target.value }))}
                    />
                  )}
                </Field>
              </>
            ) : null}
            {dialog.kind === "direction" ? (
              <fieldset className="sm:col-span-2">
                <legend className="mb-1.5 text-sm font-medium">{c.prerequisites}</legend>
                <div className="grid max-h-40 gap-1 overflow-y-auto rounded-md border border-border p-2 sm:grid-cols-2">
                  {directions
                    .filter((d) => d.id !== dialog.item?.id)
                    .map((d) => (
                      <label key={d.id} className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          className="accent-[var(--accent)]"
                          checked={prereqs.includes(d.id)}
                          onChange={(e) =>
                            setPrereqs((p) => (e.target.checked ? [...p, d.id] : p.filter((x) => x !== d.id)))
                          }
                        />
                        {d.title.en}
                      </label>
                    ))}
                </div>
              </fieldset>
            ) : null}
          </div>
        ) : null}
      </Dialog>
    </div>
  );
}
