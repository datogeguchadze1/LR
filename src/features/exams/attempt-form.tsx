"use client";

import { clsx } from "clsx";
import { CheckCircle2, XCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Alert } from "@/components/ui/feedback";
import { format } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/client";
import { submitExam } from "./actions";
import type { AttemptQuestion, AttemptResult } from "./queries";

type Answer = { selected: number[] } | { output: string };

function QuestionBody({
  question,
  answer,
  onChange,
  disabled,
  result,
}: {
  question: AttemptQuestion;
  answer?: Answer;
  onChange: (a: Answer) => void;
  disabled: boolean;
  result?: AttemptResult;
}) {
  const { t } = useI18n();
  const multiple = question.type === "multiple_choice";
  const correct = new Set(result?.key.correct ?? []);
  const given = new Set(result?.given?.selected ?? (answer && "selected" in answer ? answer.selected : []));

  return (
    <fieldset disabled={disabled}>
      <legend className="mb-2 font-medium">{question.prompt}</legend>
      {multiple ? <p className="mb-2 text-xs text-muted">{t.check.selectAll}</p> : null}
      {question.code ? (
        <pre className="mb-3 overflow-x-auto rounded-md border border-code-border bg-code p-3 font-mono text-xs leading-relaxed">
          {question.code}
        </pre>
      ) : null}
      {question.type === "predict_output" ? (
        <div className="space-y-2">
          <textarea
            aria-label={t.check.outputLabel}
            rows={3}
            spellCheck={false}
            value={result?.given?.output ?? (answer && "output" in answer ? answer.output : "")}
            onChange={(e) => onChange({ output: e.target.value })}
            className="block w-full rounded-md border border-code-border bg-code px-3 py-2 font-mono text-sm text-fg outline-none focus-visible:border-accent"
          />
          {result && !result.correct ? (
            <div className="text-sm">
              <p className="text-xs text-subtle">{t.exams.correctAnswer}</p>
              <pre className="mt-1 rounded-md bg-surface px-3 py-2 font-mono text-xs">
                {result.key.output}
              </pre>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="space-y-1.5">
          {question.options.map(({ index, text }) => {
            const checked = given.has(index);
            return (
              <label
                key={index}
                className={clsx(
                  "flex items-start gap-3 rounded-md border px-3 py-2 text-sm",
                  disabled ? "cursor-default" : "cursor-pointer",
                  result
                    ? correct.has(index)
                      ? "border-success/50 bg-success-soft"
                      : checked
                        ? "border-danger/40 bg-danger-soft"
                        : "border-border"
                    : checked
                      ? "border-accent bg-accent-soft/60"
                      : "border-border hover:bg-surface",
                )}
              >
                <input
                  type={multiple ? "checkbox" : "radio"}
                  name={`q-${question.id}`}
                  className="mt-0.5 size-4 shrink-0 accent-[var(--accent)]"
                  checked={checked}
                  onChange={(e) => {
                    const current = answer && "selected" in answer ? answer.selected : [];
                    onChange({
                      selected: multiple
                        ? e.target.checked
                          ? [...current, index]
                          : current.filter((x) => x !== index)
                        : [index],
                    });
                  }}
                />
                <span className="min-w-0 flex-1 wrap-anywhere">{text}</span>
                {result && correct.has(index) ? (
                  <CheckCircle2 className="size-4 shrink-0 text-success" aria-label={t.exams.correctAnswer} />
                ) : null}
              </label>
            );
          })}
        </div>
      )}
    </fieldset>
  );
}

export function AttemptForm({
  attemptId,
  slug,
  questions,
  results,
}: {
  attemptId: string;
  slug: string;
  questions: AttemptQuestion[];
  results: AttemptResult[] | null;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const submitted = results !== null;

  const unanswered = questions.filter((q) => {
    const a = answers[q.id];
    if (!a) return true;
    return "selected" in a ? a.selected.length === 0 : !a.output.trim();
  }).length;

  const submit = () =>
    start(async () => {
      const response = await submitExam(attemptId, slug, answers);
      setConfirm(false);
      if (!response.ok) {
        setError(t.common.unknownError);
        return;
      }
      router.refresh();
    });

  return (
    <>
      <ol className="space-y-4">
        {questions.map((q, i) => {
          const result = results?.find((r) => r.questionId === q.id);
          return (
            <li key={q.id} className="rounded-lg border border-border px-4 py-4 sm:px-5">
              <div className="mb-2 flex items-center gap-2 text-xs text-subtle">
                <span className="tabular-nums">
                  {i + 1} / {questions.length}
                </span>
                {result ? (
                  result.correct ? (
                    <span className="inline-flex items-center gap-1 text-success">
                      <CheckCircle2 className="size-3.5" aria-hidden />
                      {t.check.correct}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-danger">
                      <XCircle className="size-3.5" aria-hidden />
                      {t.check.incorrect}
                    </span>
                  )
                ) : null}
              </div>
              <QuestionBody
                question={q}
                answer={answers[q.id]}
                onChange={(a) => setAnswers((all) => ({ ...all, [q.id]: a }))}
                disabled={submitted || pending}
                result={result}
              />
              {result?.explanation ? (
                <p className="mt-3 rounded-md bg-surface px-3 py-2 text-sm text-muted">
                  {result.explanation}
                </p>
              ) : null}
            </li>
          );
        })}
      </ol>

      {!submitted ? (
        <div className="sticky bottom-0 mt-6 flex flex-wrap items-center gap-3 border-t border-border bg-bg/95 py-4 backdrop-blur">
          <Button onClick={() => setConfirm(true)} loading={pending}>
            {t.exams.submit}
          </Button>
          {unanswered ? (
            <span className="text-sm text-subtle">{format(t.exams.unanswered, { count: unanswered })}</span>
          ) : null}
          {error ? <Alert tone="danger">{error}</Alert> : null}
        </div>
      ) : null}

      <Dialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title={t.exams.submit}
        closeLabel={t.common.close}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(false)}>
              {t.common.cancel}
            </Button>
            <Button onClick={submit} loading={pending}>
              {t.exams.submit}
            </Button>
          </>
        }
      >
        <p className="text-sm">{t.exams.submitConfirm}</p>
        {unanswered ? (
          <p className="mt-2 text-sm text-warning">{format(t.exams.unanswered, { count: unanswered })}</p>
        ) : null}
      </Dialog>
    </>
  );
}
