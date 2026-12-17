"use client";

import { clsx } from "clsx";
import { ExternalLink, Plus, RotateCcw, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Alert, Badge } from "@/components/ui/feedback";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import {
  document as documentSchema,
  normalizeHeadingIds,
  type LessonDocument,
} from "@/features/content/blocks";
import { markdownToDocument } from "@/features/content/markdown";
import { documentToMarkdown } from "@/features/content/to-markdown";
import { format } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/client";
import { BlockListEditor } from "./block-editor";
import {
  discardLessonDraft,
  publishLessonDraft,
  restoreLessonVersion,
  saveLessonDraft,
  saveLessonSettings,
  saveReferences,
  type LessonDraft,
} from "./content-actions";

export type LocaleContent = {
  draft: LessonDraft | null;
  draftSavedAt: string | null;
  published: LessonDraft | null;
};
export type LessonEditorData = {
  id: string;
  slug: string;
  directionSlug: string | null;
  status: string;
  contentVersion: number;
  difficulty: "beginner" | "intermediate" | "advanced" | "expert";
  minutes: number;
  completion: { read?: boolean; knowledgeCheck?: boolean; exercises?: "all" | string[] };
  prerequisites: string[];
  related: string[];
  version: { ecmascript: string; node: string; browsers: string; deprecated: string[] };
  references: { title: string; url: string; source: string }[];
  exercises: { id: string; slug: string; title: string; type: string; status: string }[];
  knowledgeCheck: { bankId: string | null; questionCount: number };
  versions: { id: string; locale: string; version: number; createdAt: string; note: string }[];
  content: { en: LocaleContent; ka: LocaleContent };
};

const emptyDraft: LessonDraft = {
  title: "",
  summary: "",
  objectives: [],
  body: { blocks: [] },
  versionNotes: "",
};

function Message({ value }: { value: { tone: "success" | "danger"; text: string } | null }) {
  return value ? <Alert tone={value.tone}>{value.text}</Alert> : null;
}

function ContentTab({
  lessonId,
  locale,
  content,
  exerciseSlugs,
  previewHref,
}: {
  lessonId: string;
  locale: "en" | "ka";
  content: LocaleContent;
  exerciseSlugs: string[];
  previewHref: string;
}) {
  const { t } = useI18n();
  const l = t.admin.lesson;
  const router = useRouter();
  const initial = content.draft ?? content.published ?? emptyDraft;
  const [draft, setDraft] = useState<LessonDraft>(initial);
  const [mode, setMode] = useState<"blocks" | "source">("blocks");
  const [source, setSource] = useState("");
  const [message, setMessage] = useState<{ tone: "success" | "danger"; text: string } | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();
  const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

  /** Returns the current draft with the source view applied, or null if the Markdown is invalid. */
  const current = (): LessonDraft | null => {
    let body: LessonDocument = draft.body;
    if (mode === "source") {
      try {
        body = markdownToDocument(source);
      } catch (error) {
        setMessage({
          tone: "danger",
          text: format(l.sourceError, { message: error instanceof Error ? error.message : String(error) }),
        });
        return null;
      }
    }
    const parsed = documentSchema.safeParse(normalizeHeadingIds(body));
    if (!parsed.success) {
      setMessage({
        tone: "danger",
        text: format(l.sourceError, { message: parsed.error.issues[0]?.message ?? "" }),
      });
      return null;
    }
    return { ...draft, body: parsed.data, objectives: draft.objectives.filter((o) => o.trim()) };
  };

  const save = (then?: () => Promise<void>) =>
    start(async () => {
      setMessage(null);
      const next = current();
      if (!next) return;
      setDraft(next);
      const result = await saveLessonDraft(lessonId, locale, next);
      if (!result.ok) {
        setMessage({ tone: "danger", text: `${t.admin.curriculum.errors.generic} (${result.error})` });
        return;
      }
      if (then) await then();
      else setMessage({ tone: "success", text: l.draftSaved });
      router.refresh();
    });

  const publish = () =>
    save(async () => {
      const result = await publishLessonDraft(lessonId, locale);
      setConfirm(false);
      setMessage(
        result.ok ? { tone: "success", text: l.publishedOk } : { tone: "danger", text: result.error },
      );
    });

  return (
    <div className="space-y-5" lang={locale}>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {content.draftSavedAt ? (
          <Badge tone="warning">
            {format(l.draftStatus, { date: dateFormat.format(new Date(content.draftSavedAt)) })}
          </Badge>
        ) : (
          <span className="text-subtle">{l.noDraft}</span>
        )}
        <span className="ml-auto flex flex-wrap gap-2">
          <Link
            href={`${previewHref}?locale=${locale}`}
            target="_blank"
            className="inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-sm text-muted hover:bg-surface-2 hover:text-fg"
          >
            <ExternalLink className="size-3.5" aria-hidden />
            {l.preview}
          </Link>
          {content.draft ? (
            <Button
              size="sm"
              variant="ghost"
              loading={pending}
              onClick={() =>
                start(async () => {
                  await discardLessonDraft(lessonId, locale);
                  setDraft(content.published ?? emptyDraft);
                  router.refresh();
                })
              }
            >
              {l.discardDraft}
            </Button>
          ) : null}
          <Button size="sm" variant="secondary" loading={pending} onClick={() => save()}>
            {l.saveDraft}
          </Button>
          <Button size="sm" onClick={() => setConfirm(true)}>
            {l.publish}
          </Button>
        </span>
      </div>
      <Message value={message} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={l.title}>
          {(p) => (
            <Input
              {...p}
              value={draft.title}
              maxLength={160}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            />
          )}
        </Field>
        <Field label={l.versionNotes}>
          {(p) => (
            <Input
              {...p}
              value={draft.versionNotes}
              onChange={(e) => setDraft({ ...draft, versionNotes: e.target.value })}
            />
          )}
        </Field>
        <Field label={l.summary} className="sm:col-span-2">
          {(p) => (
            <Textarea
              {...p}
              value={draft.summary}
              onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
            />
          )}
        </Field>
        <Field label={l.objectives} description={l.objectivesHelp} className="sm:col-span-2">
          {(p) => (
            <Textarea
              {...p}
              value={draft.objectives.join("\n")}
              onChange={(e) => setDraft({ ...draft, objectives: e.target.value.split("\n") })}
            />
          )}
        </Field>
      </div>

      <section aria-label={l.body}>
        <div className="mb-3 flex items-center gap-2">
          <h3 className="text-sm font-semibold">{l.body}</h3>
          <div role="tablist" className="ml-auto flex rounded-md border border-border p-0.5">
            {(["blocks", "source"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => {
                  if (m === mode) return;
                  if (m === "source") {
                    setSource(documentToMarkdown(draft.body));
                    setMode("source");
                  } else {
                    try {
                      setDraft({ ...draft, body: markdownToDocument(source) });
                      setMode("blocks");
                      setMessage(null);
                    } catch (error) {
                      setMessage({
                        tone: "danger",
                        text: format(l.sourceError, {
                          message: error instanceof Error ? error.message : String(error),
                        }),
                      });
                    }
                  }
                }}
                className={clsx(
                  "rounded-[5px] px-2.5 py-1 text-xs font-medium",
                  mode === m ? "bg-surface-3 text-fg" : "text-muted hover:text-fg",
                )}
              >
                {m === "blocks" ? l.blocks : l.source}
              </button>
            ))}
          </div>
        </div>
        {mode === "blocks" ? (
          <BlockListEditor
            blocks={draft.body.blocks}
            allowLayers
            exerciseSlugs={exerciseSlugs}
            onChange={(blocks) => setDraft({ ...draft, body: { blocks } })}
          />
        ) : (
          <textarea
            aria-label={l.source}
            value={source}
            spellCheck={false}
            onChange={(e) => setSource(e.target.value)}
            rows={30}
            className="block w-full rounded-md border border-code-border bg-code px-3 py-2 font-mono text-[0.8125rem] leading-6 text-fg outline-none focus-visible:border-accent"
          />
        )}
      </section>

      <Dialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title={l.publish}
        closeLabel={t.common.close}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(false)}>
              {t.common.cancel}
            </Button>
            <Button loading={pending} onClick={publish}>
              {l.publish}
            </Button>
          </>
        }
      >
        <p className="text-sm">
          {format(l.publishConfirm, {
            language: locale === "en" ? t.admin.overview.english : t.admin.overview.georgian,
          })}
        </p>
      </Dialog>
    </div>
  );
}

function SettingsTab({ data }: { data: LessonEditorData }) {
  const { t } = useI18n();
  const l = t.admin.lesson;
  const router = useRouter();
  const [slug, setSlug] = useState(data.slug);
  const [difficulty, setDifficulty] = useState(data.difficulty);
  const [minutes, setMinutes] = useState(data.minutes);
  const [read, setRead] = useState(data.completion.read ?? true);
  const [check, setCheck] = useState(data.completion.knowledgeCheck ?? false);
  const [exMode, setExMode] = useState<"none" | "all" | "listed">(
    data.completion.exercises === "all"
      ? "all"
      : Array.isArray(data.completion.exercises)
        ? "listed"
        : "none",
  );
  const [listed, setListed] = useState(
    Array.isArray(data.completion.exercises) ? data.completion.exercises.join(", ") : "",
  );
  const [prereqs, setPrereqs] = useState(data.prerequisites.join(", "));
  const [related, setRelated] = useState(data.related.join(", "));
  const [version, setVersion] = useState(data.version);
  const [message, setMessage] = useState<{ tone: "success" | "danger"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const split = (v: string) =>
    v
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

  return (
    <div className="max-w-3xl space-y-5">
      <Message value={message} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={t.admin.curriculum.slug}>
          {(p) => (
            <Input {...p} value={slug} className="font-mono" onChange={(e) => setSlug(e.target.value)} />
          )}
        </Field>
        <Field label={l.difficulty}>
          {(p) => (
            <Select
              {...p}
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as typeof difficulty)}
            >
              {(["beginner", "intermediate", "advanced", "expert"] as const).map((d) => (
                <option key={d} value={d}>
                  {t.learn.difficulty[d]}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={l.minutes}>
          {(p) => (
            <Input
              {...p}
              type="number"
              min={1}
              max={600}
              value={minutes}
              onChange={(e) => setMinutes(Number(e.target.value))}
            />
          )}
        </Field>
      </div>
      <fieldset className="space-y-2 rounded-lg border border-border p-4">
        <legend className="px-1 text-sm font-semibold">{l.completion}</legend>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="accent-[var(--accent)]"
            checked={read}
            onChange={(e) => setRead(e.target.checked)}
          />
          {l.requireRead}
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="accent-[var(--accent)]"
            checked={check}
            onChange={(e) => setCheck(e.target.checked)}
          />
          {l.requireCheck}
        </label>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span>{l.requireExercises}</span>
          <Select
            value={exMode}
            onChange={(e) => setExMode(e.target.value as typeof exMode)}
            className="h-8 w-auto"
            aria-label={l.requireExercises}
          >
            <option value="none">{t.admin.exams.none}</option>
            <option value="all">{l.exercisesAll}</option>
            <option value="listed">{l.exercisesListed}</option>
          </Select>
          {exMode === "listed" ? (
            <Input
              value={listed}
              onChange={(e) => setListed(e.target.value)}
              className="h-8 flex-1 font-mono"
              aria-label={l.exercisesListed}
            />
          ) : null}
        </div>
      </fieldset>
      <Field label={l.prerequisites}>
        {(p) => (
          <Input {...p} value={prereqs} className="font-mono" onChange={(e) => setPrereqs(e.target.value)} />
        )}
      </Field>
      <Field label={l.related}>
        {(p) => (
          <Input {...p} value={related} className="font-mono" onChange={(e) => setRelated(e.target.value)} />
        )}
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={l.ecmascript}>
          {(p) => (
            <Input
              {...p}
              value={version.ecmascript}
              onChange={(e) => setVersion({ ...version, ecmascript: e.target.value })}
            />
          )}
        </Field>
        <Field label={l.node}>
          {(p) => (
            <Input
              {...p}
              value={version.node}
              onChange={(e) => setVersion({ ...version, node: e.target.value })}
            />
          )}
        </Field>
        <Field label={l.browsers}>
          {(p) => (
            <Input
              {...p}
              value={version.browsers}
              onChange={(e) => setVersion({ ...version, browsers: e.target.value })}
            />
          )}
        </Field>
      </div>
      <Field label={l.deprecated}>
        {(p) => (
          <Textarea
            {...p}
            value={version.deprecated.join("\n")}
            onChange={(e) =>
              setVersion({ ...version, deprecated: e.target.value.split("\n").filter((x) => x.trim()) })
            }
          />
        )}
      </Field>
      <Button
        loading={pending}
        onClick={() =>
          start(async () => {
            const result = await saveLessonSettings(data.id, {
              slug,
              difficulty,
              minutes,
              completion: {
                read,
                knowledgeCheck: check,
                exercises: exMode === "all" ? "all" : exMode === "listed" ? split(listed) : null,
              },
              prerequisites: split(prereqs),
              related: split(related),
              version,
            });
            setMessage(
              result.ok
                ? { tone: "success", text: t.admin.curriculum.saved }
                : { tone: "danger", text: result.error },
            );
            if (result.ok) router.refresh();
          })
        }
      >
        {t.common.save}
      </Button>
    </div>
  );
}

function ReferencesTab({ data }: { data: LessonEditorData }) {
  const { t } = useI18n();
  const l = t.admin.lesson;
  const [refs, setRefs] = useState(data.references);
  const [message, setMessage] = useState<{ tone: "success" | "danger"; text: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="max-w-4xl space-y-4">
      <Message value={message} />
      {refs.map((r, i) => (
        <div
          key={i}
          className="grid items-end gap-3 rounded-lg border border-border p-3 sm:grid-cols-[1fr_1.5fr_9rem_auto]"
        >
          <Field label={l.refTitle}>
            {(p) => (
              <Input
                {...p}
                value={r.title}
                onChange={(e) => setRefs(refs.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))}
              />
            )}
          </Field>
          <Field label={l.refUrl}>
            {(p) => (
              <Input
                {...p}
                value={r.url}
                className="font-mono"
                onChange={(e) => setRefs(refs.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))}
              />
            )}
          </Field>
          <Field label={l.refSource}>
            {(p) => (
              <Input
                {...p}
                value={r.source}
                onChange={(e) =>
                  setRefs(refs.map((x, j) => (j === i ? { ...x, source: e.target.value } : x)))
                }
              />
            )}
          </Field>
          <Button
            variant="ghost"
            aria-label={l.removeReference}
            onClick={() => setRefs(refs.filter((_, j) => j !== i))}
            icon={<Trash2 className="size-4" aria-hidden />}
          />
        </div>
      ))}
      <div className="flex gap-2">
        <Button
          variant="secondary"
          icon={<Plus className="size-4" aria-hidden />}
          onClick={() => setRefs([...refs, { title: "", url: "https://", source: "MDN" }])}
        >
          {l.addReference}
        </Button>
        <Button
          loading={pending}
          onClick={() =>
            start(async () => {
              const result = await saveReferences(data.id, refs);
              setMessage(
                result.ok
                  ? { tone: "success", text: t.admin.curriculum.saved }
                  : { tone: "danger", text: t.admin.curriculum.errors.invalid },
              );
            })
          }
        >
          {t.common.save}
        </Button>
      </div>
    </div>
  );
}

function HistoryTab({ data }: { data: LessonEditorData }) {
  const { t } = useI18n();
  const l = t.admin.lesson;
  const router = useRouter();
  const [target, setTarget] = useState<LessonEditorData["versions"][number] | null>(null);
  const [pending, start] = useTransition();
  const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
  if (!data.versions.length) return <p className="text-sm text-subtle">{l.noVersions}</p>;
  return (
    <>
      <table className="w-full max-w-3xl text-left text-sm">
        <tbody className="divide-y divide-border">
          {data.versions.map((v) => (
            <tr key={v.id}>
              <td className="py-2 pr-4 font-mono">v{v.version}</td>
              <td className="py-2 pr-4 uppercase">{v.locale}</td>
              <td className="py-2 pr-4 text-muted">{dateFormat.format(new Date(v.createdAt))}</td>
              <td className="py-2 pr-4 text-muted">{v.note}</td>
              <td className="py-2 text-right">
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<RotateCcw className="size-3.5" aria-hidden />}
                  onClick={() => setTarget(v)}
                >
                  {l.restore}
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <Dialog
        open={target !== null}
        onClose={() => setTarget(null)}
        title={l.restore}
        closeLabel={t.common.close}
        footer={
          <>
            <Button variant="secondary" onClick={() => setTarget(null)}>
              {t.common.cancel}
            </Button>
            <Button
              loading={pending}
              onClick={() =>
                start(async () => {
                  if (target) await restoreLessonVersion(target.id);
                  setTarget(null);
                  router.refresh();
                })
              }
            >
              {l.restore}
            </Button>
          </>
        }
      >
        <p className="text-sm">{target ? format(l.restoreConfirm, { version: target.version }) : null}</p>
      </Dialog>
    </>
  );
}

export function LessonEditor({ data }: { data: LessonEditorData }) {
  const { t } = useI18n();
  const l = t.admin.lesson;
  const [tab, setTab] = useState<
    "content-en" | "content-ka" | "settings" | "references" | "exercises" | "history"
  >("content-en");
  const tabs: { key: typeof tab; label: string }[] = [
    { key: "content-en", label: `${l.content} (EN)` },
    { key: "content-ka", label: `${l.content} (KA)` },
    { key: "settings", label: l.settings },
    { key: "references", label: l.references },
    { key: "exercises", label: `${l.exercises} / ${l.knowledgeCheck}` },
    { key: "history", label: l.history },
  ];
  const exerciseSlugs = data.exercises.map((e) => e.slug);
  const panel: Record<typeof tab, ReactNode> = {
    "content-en": (
      <ContentTab
        key="en"
        lessonId={data.id}
        locale="en"
        content={data.content.en}
        exerciseSlugs={exerciseSlugs}
        previewHref={`/admin/preview/lessons/${data.id}`}
      />
    ),
    "content-ka": (
      <ContentTab
        key="ka"
        lessonId={data.id}
        locale="ka"
        content={data.content.ka}
        exerciseSlugs={exerciseSlugs}
        previewHref={`/admin/preview/lessons/${data.id}`}
      />
    ),
    settings: <SettingsTab data={data} />,
    references: <ReferencesTab data={data} />,
    exercises: (
      <div className="max-w-3xl space-y-6">
        <ul className="divide-y divide-border rounded-lg border border-border">
          {data.exercises.map((e) => (
            <li key={e.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
              <Link href={`/admin/exercises/${e.id}`} className="flex-1 font-medium hover:text-accent">
                {e.title}
              </Link>
              <span className="font-mono text-xs text-subtle">{e.slug}</span>
              <Badge>{t.exercise.types[e.type as keyof typeof t.exercise.types]}</Badge>
              <Badge tone={e.status === "published" ? "success" : "warning"}>{e.status}</Badge>
            </li>
          ))}
        </ul>
        <Link
          href={`/admin/exercises/new?lesson=${data.id}`}
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border-strong px-4 text-sm font-medium hover:bg-surface-2"
        >
          <Plus className="size-4" aria-hidden />
          {t.admin.exercise.new}
        </Link>
        <div className="rounded-lg border border-border p-4 text-sm">
          <p className="font-semibold">{l.knowledgeCheck}</p>
          <p className="mt-1 text-muted">
            {format(t.admin.banks.questions, { count: data.knowledgeCheck.questionCount })}
          </p>
          <Link
            href={
              data.knowledgeCheck.bankId
                ? `/admin/banks/${data.knowledgeCheck.bankId}`
                : `/admin/banks/new?lesson=${data.id}`
            }
            className="mt-2 inline-block text-accent hover:underline"
          >
            {data.knowledgeCheck.bankId ? t.admin.curriculum.edit : t.admin.banks.new}
          </Link>
        </div>
      </div>
    ),
    history: <HistoryTab data={data} />,
  };

  return (
    <div>
      <div role="tablist" className="flex scrollbar-thin gap-1 overflow-x-auto border-b border-border">
        {tabs.map((x) => (
          <button
            key={x.key}
            type="button"
            role="tab"
            aria-selected={tab === x.key}
            onClick={() => setTab(x.key)}
            className={clsx(
              "-mb-px border-b-2 px-3 py-2 text-sm font-medium whitespace-nowrap",
              tab === x.key ? "border-accent text-fg" : "border-transparent text-muted hover:text-fg",
            )}
          >
            {x.label}
          </button>
        ))}
      </div>
      <div className="pt-6">{panel[tab]}</div>
    </div>
  );
}
