"use client";

import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Alert, Badge } from "@/components/ui/feedback";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { useI18n } from "@/lib/i18n/client";
import {
  createBank,
  deleteQuestion,
  saveExam,
  saveQuestion,
  saveXpConfig,
  type ExamInput,
  type QuestionInput,
  type XpInput,
} from "./assessment-actions";

type Msg = { tone: "success" | "danger"; text: string } | null;
const lines = (v: string) => v.split("\n").filter((x) => x.trim());
const csv = (v: string) =>
  v
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);

export function NewBankForm({
  lessons,
  lessonId,
}: {
  lessons: { id: string; label: string }[];
  lessonId: string | null;
}) {
  const { t } = useI18n();
  const b = t.admin.banks;
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [lesson, setLesson] = useState(lessonId ?? "");
  const [msg, setMsg] = useState<Msg>(null);
  const [pending, start] = useTransition();
  return (
    <div className="max-w-xl space-y-4">
      {msg ? <Alert tone={msg.tone}>{msg.text}</Alert> : null}
      <Field label={b.bankTitle}>
        {(p) => <Input {...p} value={title} onChange={(e) => setTitle(e.target.value)} />}
      </Field>
      <Field label={t.admin.curriculum.slug} description={t.admin.curriculum.slugHelp}>
        {(p) => <Input {...p} className="font-mono" value={slug} onChange={(e) => setSlug(e.target.value)} />}
      </Field>
      <Field label={b.lessonBank}>
        {(p) => (
          <Select {...p} value={lesson} onChange={(e) => setLesson(e.target.value)}>
            <option value="">{t.admin.exams.none}</option>
            {lessons.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Button
        loading={pending}
        onClick={() =>
          start(async () => {
            const result = await createBank({ title, slug, lessonId: lesson || null });
            if (result.ok) router.push(`/admin/banks/${result.data.id}`);
            else setMsg({ tone: "danger", text: result.error });
          })
        }
      >
        {b.new}
      </Button>
    </div>
  );
}

export type QuestionValue = Omit<QuestionInput, "correct"> & {
  correct: { correct?: number[]; output?: string; blanks?: string[][] };
};

export function QuestionEditor({ initial, onDone }: { initial: QuestionValue; onDone?: () => void }) {
  const { t } = useI18n();
  const b = t.admin.banks;
  const router = useRouter();
  const [q, setQ] = useState(initial);
  const [msg, setMsg] = useState<Msg>(null);
  const [pending, start] = useTransition();
  const choice = ["single_choice", "multiple_choice", "true_false"].includes(q.type);
  const set = <K extends keyof QuestionValue>(k: K, v: QuestionValue[K]) => setQ((x) => ({ ...x, [k]: v }));

  const save = () =>
    start(async () => {
      const correct = choice
        ? { correct: q.correct.correct ?? [] }
        : q.type === "predict_output"
          ? { output: q.correct.output ?? "" }
          : { blanks: q.correct.blanks ?? [] };
      const result = await saveQuestion({ ...q, correct });
      if (!result.ok) return setMsg({ tone: "danger", text: result.error });
      setMsg({ tone: "success", text: t.admin.curriculum.saved });
      if (!q.id) setQ({ ...q, id: result.data.id });
      router.refresh();
      onDone?.();
    });

  return (
    <div className="space-y-4 rounded-lg border border-border p-4">
      {msg ? <Alert tone={msg.tone}>{msg.text}</Alert> : null}
      <div className="grid gap-3 sm:grid-cols-4">
        <Field label={b.type}>
          {(p) => (
            <Select
              {...p}
              value={q.type}
              onChange={(e) => set("type", e.target.value as QuestionValue["type"])}
            >
              {Object.entries(b.types).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={t.admin.exercise.testKey}>
          {(p) => (
            <Input {...p} className="font-mono" value={q.key} onChange={(e) => set("key", e.target.value)} />
          )}
        </Field>
        <Field label={t.admin.lesson.difficulty}>
          {(p) => (
            <Select
              {...p}
              value={q.difficulty}
              onChange={(e) => set("difficulty", e.target.value as QuestionValue["difficulty"])}
            >
              {(["beginner", "intermediate", "advanced", "expert"] as const).map((d) => (
                <option key={d} value={d}>
                  {t.learn.difficulty[d]}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={t.admin.exercise.status}>
          {(p) => (
            <Select
              {...p}
              value={q.status}
              onChange={(e) => set("status", e.target.value as QuestionValue["status"])}
            >
              <option value="draft">{t.admin.curriculum.draft}</option>
              <option value="published">{t.admin.curriculum.published}</option>
            </Select>
          )}
        </Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={b.promptEn}>
          {(p) => (
            <Textarea
              {...p}
              value={q.prompt.en}
              onChange={(e) => set("prompt", { ...q.prompt, en: e.target.value })}
            />
          )}
        </Field>
        <Field label={b.promptKa}>
          {(p) => (
            <Textarea
              {...p}
              lang="ka"
              value={q.prompt.ka}
              onChange={(e) => set("prompt", { ...q.prompt, ka: e.target.value })}
            />
          )}
        </Field>
      </div>
      <Field label={b.code}>
        {(p) => (
          <Textarea
            {...p}
            className="font-mono"
            value={q.code}
            onChange={(e) => set("code", e.target.value)}
          />
        )}
      </Field>
      {choice ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={b.optionsEn}>
              {(p) => (
                <Textarea
                  {...p}
                  value={q.options.en.join("\n")}
                  onChange={(e) => set("options", { ...q.options, en: lines(e.target.value) })}
                />
              )}
            </Field>
            <Field label={b.optionsKa}>
              {(p) => (
                <Textarea
                  {...p}
                  lang="ka"
                  value={q.options.ka.join("\n")}
                  onChange={(e) => set("options", { ...q.options, ka: lines(e.target.value) })}
                />
              )}
            </Field>
          </div>
          <Field label={b.correct}>
            {(p) => (
              <Input
                {...p}
                value={(q.correct.correct ?? []).map((i) => i + 1).join(", ")}
                onChange={(e) =>
                  set("correct", {
                    correct: csv(e.target.value)
                      .map((x) => Number(x) - 1)
                      .filter((x) => Number.isInteger(x) && x >= 0),
                  })
                }
              />
            )}
          </Field>
        </>
      ) : q.type === "predict_output" ? (
        <Field label={b.output}>
          {(p) => (
            <Textarea
              {...p}
              className="font-mono"
              value={q.correct.output ?? ""}
              onChange={(e) => set("correct", { output: e.target.value })}
            />
          )}
        </Field>
      ) : (
        <Field label={t.admin.exercise.blanks}>
          {(p) => (
            <Textarea
              {...p}
              className="font-mono"
              value={(q.correct.blanks ?? []).map((x) => x.join(" | ")).join("\n")}
              onChange={(e) =>
                set("correct", {
                  blanks: lines(e.target.value).map((l) => l.split("|").map((s) => s.trim())),
                })
              }
            />
          )}
        </Field>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={b.explanationEn}>
          {(p) => (
            <Textarea
              {...p}
              value={q.explanation.en}
              onChange={(e) => set("explanation", { ...q.explanation, en: e.target.value })}
            />
          )}
        </Field>
        <Field label={b.explanationKa}>
          {(p) => (
            <Textarea
              {...p}
              lang="ka"
              value={q.explanation.ka}
              onChange={(e) => set("explanation", { ...q.explanation, ka: e.target.value })}
            />
          )}
        </Field>
      </div>
      <div className="flex gap-2">
        <Button loading={pending} onClick={save}>
          {b.save}
        </Button>
        {q.id ? (
          <Button
            variant="ghost"
            icon={<Trash2 className="size-4" aria-hidden />}
            onClick={() => {
              if (!window.confirm(b.deleteConfirm)) return;
              start(async () => {
                await deleteQuestion(q.id!);
                router.refresh();
              });
            }}
          >
            {b.delete}
          </Button>
        ) : null}
      </div>
    </div>
  );
}

export function BankEditor({ bankId, questions }: { bankId: string; questions: QuestionValue[] }) {
  const { t } = useI18n();
  const b = t.admin.banks;
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const blank: QuestionValue = {
    bankId,
    key: `q-${questions.length + 1}`,
    type: "single_choice",
    difficulty: "beginner",
    status: "published",
    prompt: { en: "", ka: "" },
    code: "",
    options: { en: [], ka: [] },
    correct: { correct: [] },
    explanation: { en: "", ka: "" },
  };
  return (
    <div className="max-w-4xl space-y-3">
      {questions.length === 0 ? <p className="text-sm text-subtle">{b.empty}</p> : null}
      {questions.map((q) =>
        open === q.id ? (
          <QuestionEditor key={q.id} initial={q} onDone={() => setOpen(null)} />
        ) : (
          <button
            key={q.id}
            type="button"
            onClick={() => setOpen(q.id!)}
            className="flex w-full items-center gap-3 rounded-lg border border-border px-4 py-3 text-left hover:bg-surface"
          >
            <span className="font-mono text-xs text-subtle">{q.key}</span>
            <span className="min-w-0 flex-1 truncate text-sm">{q.prompt.en}</span>
            <Badge>{b.types[q.type]}</Badge>
            <Badge tone={q.status === "published" ? "success" : "warning"}>{q.status}</Badge>
          </button>
        ),
      )}
      {adding ? (
        <QuestionEditor initial={blank} onDone={() => setAdding(false)} />
      ) : (
        <Button
          variant="secondary"
          icon={<Plus className="size-4" aria-hidden />}
          onClick={() => setAdding(true)}
        >
          {b.newQuestion}
        </Button>
      )}
    </div>
  );
}

export type ExamValue = ExamInput;

export function ExamEditor({
  initial,
  directions,
  banks,
}: {
  initial: ExamValue;
  directions: { id: string; title: string; modules: { id: string; title: string }[] }[];
  banks: { id: string; title: string }[];
}) {
  const { t } = useI18n();
  const x = t.admin.exams;
  const router = useRouter();
  const [e, setE] = useState(initial);
  const [msg, setMsg] = useState<Msg>(null);
  const [pending, start] = useTransition();
  const set = <K extends keyof ExamValue>(k: K, v: ExamValue[K]) => setE((p) => ({ ...p, [k]: v }));
  const modules = directions.find((d) => d.id === e.directionId)?.modules ?? [];

  return (
    <div className="max-w-4xl space-y-4">
      {msg ? <Alert tone={msg.tone}>{msg.text}</Alert> : null}
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label={t.admin.curriculum.slug}>
          {(p) => (
            <Input
              {...p}
              className="font-mono"
              value={e.slug}
              onChange={(v) => set("slug", v.target.value)}
            />
          )}
        </Field>
        <Field label={x.kind}>
          {(p) => (
            <Select {...p} value={e.kind} onChange={(v) => set("kind", v.target.value as ExamValue["kind"])}>
              {Object.entries(t.exams.kinds).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={t.admin.exercise.status}>
          {(p) => (
            <Select
              {...p}
              value={e.status}
              onChange={(v) => set("status", v.target.value as ExamValue["status"])}
            >
              <option value="draft">{t.admin.curriculum.draft}</option>
              <option value="published">{t.admin.curriculum.published}</option>
              <option value="archived">{t.admin.curriculum.archived}</option>
            </Select>
          )}
        </Field>
        <Field label={x.direction}>
          {(p) => (
            <Select
              {...p}
              value={e.directionId ?? ""}
              onChange={(v) => setE({ ...e, directionId: v.target.value || null, moduleId: null })}
            >
              <option value="">{x.none}</option>
              {directions.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={x.module}>
          {(p) => (
            <Select {...p} value={e.moduleId ?? ""} onChange={(v) => set("moduleId", v.target.value || null)}>
              <option value="">{x.none}</option>
              {modules.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={x.xp} description={t.admin.exercise.xpHelp}>
          {(p) => (
            <Input
              {...p}
              type="number"
              min={0}
              value={e.xp ?? ""}
              onChange={(v) => set("xp", v.target.value === "" ? null : Number(v.target.value))}
            />
          )}
        </Field>
        <Field label={x.questionCount}>
          {(p) => (
            <Input
              {...p}
              type="number"
              min={1}
              value={e.questionCount}
              onChange={(v) => set("questionCount", Number(v.target.value))}
            />
          )}
        </Field>
        <Field label={x.passThreshold}>
          {(p) => (
            <Input
              {...p}
              type="number"
              min={0}
              max={100}
              value={e.passThreshold}
              onChange={(v) => set("passThreshold", Number(v.target.value))}
            />
          )}
        </Field>
        <label className="flex items-center gap-2 self-end pb-2 text-sm">
          <input
            type="checkbox"
            className="accent-[var(--accent)]"
            checked={e.shuffle}
            onChange={(v) => set("shuffle", v.target.checked)}
          />
          {x.shuffle}
        </label>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={x.titleEn}>
          {(p) => (
            <Input
              {...p}
              value={e.title.en}
              onChange={(v) => set("title", { ...e.title, en: v.target.value })}
            />
          )}
        </Field>
        <Field label={x.titleKa}>
          {(p) => (
            <Input
              {...p}
              lang="ka"
              value={e.title.ka}
              onChange={(v) => set("title", { ...e.title, ka: v.target.value })}
            />
          )}
        </Field>
        <Field label={x.descriptionEn}>
          {(p) => (
            <Textarea
              {...p}
              value={e.description.en}
              onChange={(v) => set("description", { ...e.description, en: v.target.value })}
            />
          )}
        </Field>
        <Field label={x.descriptionKa}>
          {(p) => (
            <Textarea
              {...p}
              lang="ka"
              value={e.description.ka}
              onChange={(v) => set("description", { ...e.description, ka: v.target.value })}
            />
          )}
        </Field>
      </div>
      {e.kind === "practical" ? (
        <Field label={x.tasks}>
          {(p) => (
            <Input
              {...p}
              className="font-mono"
              value={e.tasks.join(", ")}
              onChange={(v) => set("tasks", csv(v.target.value))}
            />
          )}
        </Field>
      ) : (
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">{x.banks}</legend>
          <div className="grid max-h-56 gap-1 overflow-y-auto rounded-md border border-border p-2 sm:grid-cols-2">
            {banks.map((bank) => (
              <label key={bank.id} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="accent-[var(--accent)]"
                  checked={e.bankIds.includes(bank.id)}
                  onChange={(v) =>
                    set(
                      "bankIds",
                      v.target.checked ? [...e.bankIds, bank.id] : e.bankIds.filter((id) => id !== bank.id),
                    )
                  }
                />
                {bank.title}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <Button
        loading={pending}
        onClick={() =>
          start(async () => {
            const result = await saveExam(e);
            if (!result.ok) return setMsg({ tone: "danger", text: result.error });
            setMsg({ tone: "success", text: t.admin.curriculum.saved });
            if (!e.id) router.replace(`/admin/exams/${result.data.id}`);
            else router.refresh();
          })
        }
      >
        {x.save}
      </Button>
    </div>
  );
}

export function XpSettingsForm({ initial }: { initial: XpInput }) {
  const { t } = useI18n();
  const x = t.admin.xp;
  const [c, setC] = useState(initial);
  const [levels, setLevels] = useState(initial.levels.join("\n"));
  const [msg, setMsg] = useState<Msg>(null);
  const [pending, start] = useTransition();
  const num = (label: string, value: number, onChange: (n: number) => void, step = 1) => (
    <Field label={label} key={label}>
      {(p) => (
        <Input
          {...p}
          type="number"
          min={0}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
        />
      )}
    </Field>
  );
  const group = <K extends "exercise" | "typeMultiplier" | "exam" | "project">(
    title: string,
    key: K,
    labels: Record<string, string>,
    step = 1,
  ) => (
    <fieldset className="rounded-lg border border-border p-4">
      <legend className="px-1 text-sm font-semibold">{title}</legend>
      <div className="grid gap-3 sm:grid-cols-4">
        {Object.entries(c.rules[key]).map(([k, v]) =>
          num(
            labels[k] ?? k,
            v as number,
            (n) => setC({ ...c, rules: { ...c.rules, [key]: { ...c.rules[key], [k]: n } } }),
            step,
          ),
        )}
      </div>
    </fieldset>
  );
  return (
    <div className="max-w-4xl space-y-5">
      {msg ? <Alert tone={msg.tone}>{msg.text}</Alert> : null}
      {group(x.exerciseBase, "exercise", t.learn.difficulty)}
      {group(x.typeMultiplier, "typeMultiplier", t.exercise.types, 0.1)}
      {group(x.examRewards, "exam", t.exams.kinds)}
      {group(x.projectRewards, "project", {})}
      <div className="grid gap-3 sm:grid-cols-3">
        {num(x.allTestsBonus, c.rules.allTestsBonusPercent, (n) =>
          setC({ ...c, rules: { ...c.rules, allTestsBonusPercent: n } }),
        )}
        {num(x.perfectBonus, c.rules.examPerfectBonusPercent, (n) =>
          setC({ ...c, rules: { ...c.rules, examPerfectBonusPercent: n } }),
        )}
        {num(x.lessonReward, c.rules.lesson, (n) => setC({ ...c, rules: { ...c.rules, lesson: n } }))}
        {num(x.defaultPass, c.defaultPass, (n) => setC({ ...c, defaultPass: n }))}
        {num(x.kcPass, c.knowledgeCheckPass, (n) => setC({ ...c, knowledgeCheckPass: n }))}
      </div>
      <Field label={x.levels}>
        {(p) => (
          <Textarea
            {...p}
            rows={8}
            className="font-mono"
            value={levels}
            onChange={(e) => setLevels(e.target.value)}
          />
        )}
      </Field>
      <Button
        loading={pending}
        onClick={() =>
          start(async () => {
            const parsed = lines(levels).map(Number);
            if (
              parsed.some((n) => !Number.isInteger(n)) ||
              parsed[0] !== 0 ||
              parsed.some((v, i) => i > 0 && v <= parsed[i - 1])
            ) {
              return setMsg({ tone: "danger", text: x.invalidLevels });
            }
            const result = await saveXpConfig({ ...c, levels: parsed });
            setMsg(result.ok ? { tone: "success", text: x.saved } : { tone: "danger", text: result.error });
          })
        }
      >
        {x.save}
      </Button>
    </div>
  );
}
