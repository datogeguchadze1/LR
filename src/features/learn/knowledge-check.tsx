"use client";

import { clsx } from "clsx";
import { CheckCircle2, ListChecks, XCircle } from "lucide-react";
import { usePathname } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { format } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/client";
import { useHydrated } from "@/lib/use-hydrated";
import { submitKnowledgeCheck, type KnowledgeCheckResult } from "./actions";
import { GuestNote } from "./guest-note";
import type { KnowledgeQuestion } from "./queries";

type Answer = { selected: number[] } | { output: string } | { blanks: string[] };

export function KnowledgeCheck({
  lessonId,
  questions,
  passedBefore,
  guest,
}: {
  lessonId: string;
  questions: KnowledgeQuestion[];
  passedBefore: boolean;
  guest?: boolean;
}) {
  const { t } = useI18n();
  const hydrated = useHydrated();
  const path = usePathname();
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [result, setResult] = useState<KnowledgeCheckResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const complete = questions.every((q) => {
    const a = answers[q.id];
    if (!a) return false;
    if ("selected" in a) return a.selected.length > 0;
    if ("output" in a) return a.output.trim().length > 0;
    return a.blanks.every((b) => b.trim());
  });

  const outcome = (id: string) => result?.results.find((r) => r.questionId === id);

  const submit = () => {
    if (!complete) {
      setError(t.check.answerAll);
      return;
    }
    startTransition(async () => {
      setError(null);
      const response = await submitKnowledgeCheck(lessonId, answers, path);
      if (response.ok) setResult(response.data);
      else setError(t.common.unknownError);
    });
  };

  return (
    <section aria-labelledby="knowledge-check-title" className="my-8 rounded-lg border border-border">
      <header className="flex items-center gap-2 border-b border-border bg-surface px-4 py-3">
        <ListChecks className="size-4 text-accent" aria-hidden />
        <h3 id="knowledge-check-title" className="font-semibold">
          {t.check.title}
        </h3>
        {passedBefore && !result ? (
          <span className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-success">
            <CheckCircle2 className="size-4" aria-hidden />
            {t.check.passed}
          </span>
        ) : null}
      </header>
      <ol className="divide-y divide-border">
        {questions.map((q, index) => {
          const o = outcome(q.id);
          const multiple = q.type === "multiple_choice";
          const current = answers[q.id];
          return (
            <li key={q.id} className="px-4 py-4">
              <fieldset disabled={Boolean(result)}>
                <legend className="mb-2 flex gap-2 font-medium">
                  <span className="text-subtle tabular-nums">{index + 1}.</span>
                  <span>{q.prompt}</span>
                </legend>
                {multiple ? <p className="mb-2 text-xs text-muted">{t.check.selectAll}</p> : null}
                {q.code ? (
                  <pre className="mb-3 overflow-x-auto rounded-md border border-code-border bg-code p-3 font-mono text-xs leading-relaxed">
                    {q.code}
                  </pre>
                ) : null}
                {q.type === "predict_output" ? (
                  <textarea
                    aria-label={t.check.outputLabel}
                    rows={3}
                    spellCheck={false}
                    readOnly={!hydrated}
                    value={current && "output" in current ? current.output : ""}
                    onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: { output: e.target.value } }))}
                    className="block w-full rounded-md border border-code-border bg-code px-3 py-2 font-mono text-sm text-fg outline-none focus-visible:border-accent"
                  />
                ) : (
                  <div className="space-y-1.5">
                    {q.options.map((option, i) => {
                      const selected = current && "selected" in current ? current.selected : [];
                      const checked = selected.includes(i);
                      return (
                        <label
                          key={i}
                          className={clsx(
                            "flex cursor-pointer items-start gap-3 rounded-md border px-3 py-2 text-sm",
                            checked ? "border-accent bg-accent-soft/60" : "border-border hover:bg-surface",
                          )}
                        >
                          <input
                            type={multiple ? "checkbox" : "radio"}
                            name={`q-${q.id}`}
                            className="mt-0.5 size-4 shrink-0 accent-[var(--accent)]"
                            checked={checked}
                            onChange={(e) =>
                              setAnswers((a) => ({
                                ...a,
                                [q.id]: {
                                  selected: multiple
                                    ? e.target.checked
                                      ? [...selected, i]
                                      : selected.filter((x) => x !== i)
                                    : [i],
                                },
                              }))
                            }
                          />
                          <span className="min-w-0 wrap-anywhere">{option}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </fieldset>
              {o ? (
                <div
                  className={clsx(
                    "mt-3 flex gap-2 rounded-md px-3 py-2 text-sm",
                    o.correct ? "bg-success-soft" : "bg-danger-soft",
                  )}
                >
                  {o.correct ? (
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                  ) : (
                    <XCircle className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />
                  )}
                  <p>
                    <span className="font-medium">{o.correct ? t.check.correct : t.check.incorrect}. </span>
                    {o.explanation}
                  </p>
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>
      <footer className="space-y-3 border-t border-border px-4 py-3">
        {error ? <Alert tone="danger">{error}</Alert> : null}
        {result ? (
          <Alert
            tone={result.passed ? "success" : "warning"}
            title={format(t.check.score, { score: Math.round(result.score) })}
          >
            {result.passed ? t.check.passed : format(t.check.notPassed, { threshold: result.threshold })}
          </Alert>
        ) : null}
        {guest ? (
          <GuestNote />
        ) : result ? (
          <Button
            variant="secondary"
            onClick={() => {
              setResult(null);
              setAnswers({});
            }}
          >
            {t.check.tryAgain}
          </Button>
        ) : (
          <Button onClick={submit} loading={pending}>
            {t.check.submit}
          </Button>
        )}
      </footer>
    </section>
  );
}
