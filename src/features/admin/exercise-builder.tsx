"use client";

import { FlaskConical, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Alert } from "@/components/ui/feedback";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { runTests } from "@/features/runner/run";
import { format } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/client";
import { deleteExercise, saveExercise, type ExerciseInput } from "./exercise-actions";

type LocaleText = ExerciseInput["en"];
type Test = ExerciseInput["tests"][number];
export type ExerciseFormValue = Omit<ExerciseInput, "answer"> & {
  answer: { correct?: number[]; blanks?: string[][]; output?: string } | null;
};

const lines = (v: string) => v.split("\n");

function LocaleFields({
  value,
  onChange,
  type,
  lang,
}: {
  value: LocaleText;
  onChange: (v: LocaleText) => void;
  type: ExerciseInput["type"];
  lang: "en" | "ka";
}) {
  const { t } = useI18n();
  const e = t.admin.exercise;
  const code = "font-mono text-[0.8125rem]";
  const isCode = !["multiple_choice", "fill_blanks", "predict_output"].includes(type);
  return (
    <div className="grid gap-4" lang={lang}>
      <Field label={t.admin.lesson.title}>
        {(p) => (
          <Input {...p} value={value.title} onChange={(x) => onChange({ ...value, title: x.target.value })} />
        )}
      </Field>
      <Field label={e.objective}>
        {(p) => (
          <Input
            {...p}
            value={value.objective}
            onChange={(x) => onChange({ ...value, objective: x.target.value })}
          />
        )}
      </Field>
      <Field label={e.prompt}>
        {(p) => (
          <Textarea
            {...p}
            rows={6}
            className={code}
            value={value.prompt}
            onChange={(x) => onChange({ ...value, prompt: x.target.value })}
          />
        )}
      </Field>
      <Field label={e.requirements}>
        {(p) => (
          <Textarea
            {...p}
            value={value.requirements.join("\n")}
            onChange={(x) => onChange({ ...value, requirements: lines(x.target.value) })}
          />
        )}
      </Field>
      {isCode ? (
        <Field label={e.starter}>
          {(p) => (
            <Textarea
              {...p}
              rows={6}
              className={code}
              value={value.starter}
              onChange={(x) => onChange({ ...value, starter: x.target.value })}
            />
          )}
        </Field>
      ) : null}
      {type === "multiple_choice" ? (
        <Field label={e.options}>
          {(p) => (
            <Textarea
              {...p}
              value={value.options.join("\n")}
              onChange={(x) => onChange({ ...value, options: lines(x.target.value) })}
            />
          )}
        </Field>
      ) : null}
      {type === "fill_blanks" ? (
        <Field label={e.template}>
          {(p) => (
            <Textarea
              {...p}
              className={code}
              value={value.options[0] ?? ""}
              onChange={(x) => onChange({ ...value, options: [x.target.value] })}
            />
          )}
        </Field>
      ) : null}
      <Field label={e.hints}>
        {(p) => (
          <Textarea
            {...p}
            value={value.hints.join("\n")}
            onChange={(x) => onChange({ ...value, hints: lines(x.target.value) })}
          />
        )}
      </Field>
      <Field label={e.solution}>
        {(p) => (
          <Textarea
            {...p}
            rows={6}
            className={code}
            value={value.solution}
            onChange={(x) => onChange({ ...value, solution: x.target.value })}
          />
        )}
      </Field>
      <Field label={e.explanation}>
        {(p) => (
          <Textarea
            {...p}
            rows={5}
            value={value.explanation}
            onChange={(x) => onChange({ ...value, explanation: x.target.value })}
          />
        )}
      </Field>
    </div>
  );
}

export function ExerciseBuilder({ initial, backHref }: { initial: ExerciseFormValue; backHref: string }) {
  const { t } = useI18n();
  const e = t.admin.exercise;
  const router = useRouter();
  const [value, setValue] = useState(initial);
  const [lang, setLang] = useState<"en" | "ka">("en");
  const [message, setMessage] = useState<{ tone: "success" | "danger" | "warning"; text: string } | null>(
    null,
  );
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, start] = useTransition();
  const set = <K extends keyof ExerciseFormValue>(key: K, v: ExerciseFormValue[K]) =>
    setValue((x) => ({ ...x, [key]: v }));
  const isCode = !["multiple_choice", "fill_blanks", "predict_output"].includes(value.type);
  const options = value[lang].options;

  const verify = async () => {
    setMessage(null);
    try {
      const result = await runTests(
        {
          code: value.en.solution,
          runtime: value.runtime,
          tests: value.tests.map((x) => ({ id: x.key, name: x.name, kind: x.kind, code: x.code })),
        },
        10000,
      );
      const failing = (result.tests ?? []).filter(
        (o) => !o.passed && value.tests.find((x) => x.key === o.id)?.mandatory,
      );
      setMessage(
        failing.length
          ? {
              tone: "warning",
              text: `${format(e.verifyFail, { count: failing.length })} ${failing.map((f) => `${f.name}: ${f.message}`).join("; ")}`,
            }
          : { tone: "success", text: e.verifyOk },
      );
    } catch (error) {
      setMessage({ tone: "danger", text: error instanceof Error ? error.message : String(error) });
    }
  };

  const save = () =>
    start(async () => {
      const answer =
        value.type === "multiple_choice"
          ? { correct: value.answer?.correct ?? [] }
          : value.type === "fill_blanks"
            ? { blanks: value.answer?.blanks ?? [] }
            : value.type === "predict_output"
              ? { output: value.answer?.output ?? "" }
              : null;
      const result = await saveExercise({ ...value, answer, tests: isCode ? value.tests : [] });
      if (!result.ok) return setMessage({ tone: "danger", text: result.error });
      setMessage({ tone: "success", text: e.saved });
      if (!value.id) router.replace(`/admin/exercises/${result.data.id}`);
      else router.refresh();
    });

  return (
    <div className="max-w-4xl space-y-6">
      {message ? <Alert tone={message.tone}>{message.text}</Alert> : null}
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={t.admin.curriculum.slug}>
          {(p) => (
            <Input
              {...p}
              className="font-mono"
              value={value.slug}
              onChange={(x) => set("slug", x.target.value)}
            />
          )}
        </Field>
        <Field label={e.type}>
          {(p) => (
            <Select
              {...p}
              value={value.type}
              onChange={(x) => set("type", x.target.value as ExerciseInput["type"])}
            >
              {Object.entries(t.exercise.types).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={t.admin.lesson.difficulty}>
          {(p) => (
            <Select
              {...p}
              value={value.difficulty}
              onChange={(x) => set("difficulty", x.target.value as ExerciseInput["difficulty"])}
            >
              {(["beginner", "intermediate", "advanced", "expert"] as const).map((d) => (
                <option key={d} value={d}>
                  {t.learn.difficulty[d]}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={e.xp} description={e.xpHelp}>
          {(p) => (
            <Input
              {...p}
              type="number"
              min={0}
              value={value.xp ?? ""}
              onChange={(x) => set("xp", x.target.value === "" ? null : Number(x.target.value))}
            />
          )}
        </Field>
        <Field label={e.runtime}>
          {(p) => (
            <Select
              {...p}
              value={value.runtime}
              onChange={(x) => set("runtime", x.target.value as ExerciseInput["runtime"])}
            >
              <option value="browser">browser</option>
              <option value="dom">dom</option>
              <option value="typescript">typescript</option>
              <option value="react">react</option>
              <option value="python">python</option>
              <option value="csharp">csharp</option>
              <option value="sql">sql</option>
            </Select>
          )}
        </Field>
        <Field label={e.status}>
          {(p) => (
            <Select
              {...p}
              value={value.status}
              onChange={(x) => set("status", x.target.value as ExerciseInput["status"])}
            >
              <option value="draft">{t.admin.curriculum.draft}</option>
              <option value="published">{t.admin.curriculum.published}</option>
              <option value="archived">{t.admin.curriculum.archived}</option>
            </Select>
          )}
        </Field>
      </div>

      <div>
        <div role="tablist" className="mb-4 flex gap-1 border-b border-border">
          {(["en", "ka"] as const).map((l) => (
            <button
              key={l}
              type="button"
              role="tab"
              aria-selected={lang === l}
              onClick={() => setLang(l)}
              className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium ${lang === l ? "border-accent" : "border-transparent text-muted"}`}
            >
              {l === "en" ? t.admin.overview.english : t.admin.overview.georgian}
            </button>
          ))}
        </div>
        <LocaleFields
          key={lang}
          lang={lang}
          type={value.type}
          value={value[lang]}
          onChange={(v) => set(lang, v)}
        />
      </div>

      {value.type === "multiple_choice" ? (
        <fieldset className="rounded-lg border border-border p-4">
          <legend className="px-1 text-sm font-semibold">{e.correct}</legend>
          {options.map((o, i) => (
            <label key={i} className="flex items-center gap-2 py-1 text-sm">
              <input
                type="checkbox"
                className="accent-[var(--accent)]"
                checked={value.answer?.correct?.includes(i) ?? false}
                onChange={(x) => {
                  const current = value.answer?.correct ?? [];
                  set("answer", {
                    correct: x.target.checked ? [...current, i] : current.filter((c) => c !== i),
                  });
                }}
              />
              {i + 1}. {o}
            </label>
          ))}
        </fieldset>
      ) : null}
      {value.type === "fill_blanks" ? (
        <Field label={e.blanks}>
          {(p) => (
            <Textarea
              {...p}
              className="font-mono"
              value={(value.answer?.blanks ?? []).map((b) => b.join(" | ")).join("\n")}
              onChange={(x) =>
                set("answer", { blanks: lines(x.target.value).map((l) => l.split("|").map((s) => s.trim())) })
              }
            />
          )}
        </Field>
      ) : null}
      {value.type === "predict_output" ? (
        <Field label={e.output}>
          {(p) => (
            <Textarea
              {...p}
              className="font-mono"
              value={value.answer?.output ?? ""}
              onChange={(x) => set("answer", { output: x.target.value })}
            />
          )}
        </Field>
      ) : null}

      {isCode ? (
        <section className="space-y-3">
          <h2 className="text-base font-semibold">{e.tests}</h2>
          <p className="text-sm text-muted">{e.testsHelp}</p>
          {value.tests.map((test, i) => {
            const update = (patch: Partial<Test>) =>
              set(
                "tests",
                value.tests.map((x, j) => (j === i ? { ...x, ...patch } : x)),
              );
            return (
              <div key={i} className="space-y-3 rounded-lg border border-border p-3">
                <div className="grid items-end gap-3 sm:grid-cols-[10rem_1fr_8rem_auto_auto]">
                  <Field label={e.testKey}>
                    {(p) => (
                      <Input
                        {...p}
                        className="font-mono"
                        value={test.key}
                        onChange={(x) => update({ key: x.target.value })}
                      />
                    )}
                  </Field>
                  <Field label={e.testName}>
                    {(p) => (
                      <Input {...p} value={test.name} onChange={(x) => update({ name: x.target.value })} />
                    )}
                  </Field>
                  <Field label={e.testKind}>
                    {(p) => (
                      <Select
                        {...p}
                        value={test.kind}
                        onChange={(x) => update({ kind: x.target.value as Test["kind"] })}
                      >
                        <option value="unit">unit</option>
                        <option value="static">static</option>
                        <option value="types">types</option>
                      </Select>
                    )}
                  </Field>
                  <label className="flex h-10 items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      className="accent-[var(--accent)]"
                      checked={test.mandatory}
                      onChange={(x) => update({ mandatory: x.target.checked })}
                    />
                    {e.mandatory}
                  </label>
                  <Button
                    variant="ghost"
                    aria-label={t.common.delete}
                    icon={<Trash2 className="size-4" aria-hidden />}
                    onClick={() =>
                      set(
                        "tests",
                        value.tests.filter((_, j) => j !== i),
                      )
                    }
                  />
                </div>
                <textarea
                  aria-label={e.testCode}
                  value={test.code}
                  rows={Math.max(3, test.code.split("\n").length + 1)}
                  spellCheck={false}
                  onChange={(x) => update({ code: x.target.value })}
                  className="block w-full rounded-md border border-code-border bg-code px-3 py-2 font-mono text-[0.8125rem] text-fg outline-none focus-visible:border-accent"
                />
              </div>
            );
          })}
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              icon={<Plus className="size-4" aria-hidden />}
              onClick={() =>
                set("tests", [
                  ...value.tests,
                  {
                    key: `test-${value.tests.length + 1}`,
                    name: "",
                    kind: "unit",
                    code: "",
                    mandatory: true,
                  },
                ])
              }
            >
              {e.addTest}
            </Button>
            <Button
              variant="secondary"
              icon={<FlaskConical className="size-4" aria-hidden />}
              onClick={verify}
            >
              {e.verify}
            </Button>
          </div>
        </section>
      ) : null}

      <div className="flex flex-wrap gap-2 border-t border-border pt-4">
        <Button loading={pending} onClick={save}>
          {e.save}
        </Button>
        <Button variant="ghost" onClick={() => router.push(backHref)}>
          {e.back}
        </Button>
        {value.id ? (
          <Button variant="danger" className="ml-auto" onClick={() => setConfirmDelete(true)}>
            {e.delete}
          </Button>
        ) : null}
      </div>

      <Dialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title={e.delete}
        closeLabel={t.common.close}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmDelete(false)}>
              {t.common.cancel}
            </Button>
            <Button
              variant="danger"
              loading={pending}
              onClick={() =>
                start(async () => {
                  const result = await deleteExercise(value.id!);
                  if (result.ok) router.push(backHref);
                  else setMessage({ tone: "danger", text: result.error });
                })
              }
            >
              {e.delete}
            </Button>
          </>
        }
      >
        <p className="text-sm">{e.deleteConfirm}</p>
      </Dialog>
    </div>
  );
}
