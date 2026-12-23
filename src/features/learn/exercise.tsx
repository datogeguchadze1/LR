"use client";

import { clsx } from "clsx";
import {
  CheckCircle2,
  CircleDashed,
  Eye,
  FlaskConical,
  Lightbulb,
  Play,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { usePathname } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { SimpleEditor } from "@/components/editor/simple-editor";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Alert, Badge } from "@/components/ui/feedback";
import { document as documentSchema } from "@/features/content/blocks";
import { ClientDoc } from "@/features/content/client-doc";
import { ConsoleOutput } from "@/features/content/code-block";
import { CompilerNotice } from "@/features/runner/compiler-notice";
import { ReactPreview } from "@/features/runner/react-preview";
import { errorText, runTests as runExerciseTests } from "@/features/runner/run";
import type { ConsoleEntry, TestOutcome } from "@/features/runner/worker-main";
import { format } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/client";
import { useHydrated } from "@/lib/use-hydrated";
import {
  recordExerciseRun,
  revealSolution,
  submitExerciseAnswer,
  type ExerciseResult,
  type Solution,
} from "./actions";
import type { LessonExercise } from "./queries";

const CODE_TYPES = new Set(["coding", "debugging", "refactoring", "challenge", "real_world"]);

type RunState = {
  tests: TestOutcome[];
  console: ConsoleEntry[];
  error?: string;
  preview?: string;
};

export function Exercise({ exercise, prompt }: { exercise: LessonExercise; prompt: ReactNode }) {
  const { t } = useI18n();
  const hydrated = useHydrated();
  const path = usePathname();
  const isCode = CODE_TYPES.has(exercise.type);

  const [code, setCode] = useState(exercise.starterCode);
  const [selected, setSelected] = useState<number[]>([]);
  const [output, setOutput] = useState("");
  const blankCount = (exercise.options[0]?.match(/___/g) ?? []).length;
  const [blanks, setBlanks] = useState<string[]>(() => Array(blankCount).fill(""));

  const [run, setRun] = useState<RunState | null>(null);
  const [runCount, setRunCount] = useState(0);
  const [result, setResult] = useState<ExerciseResult | null>(null);
  const [answerFeedback, setAnswerFeedback] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hintsShown, setHintsShown] = useState(0);
  const [confirmSolution, setConfirmSolution] = useState(false);
  const [solution, setSolution] = useState<Solution | null>(null);
  const [pending, startTransition] = useTransition();
  const [running, setRunning] = useState(false);

  const status = result?.status ?? exercise.progress?.status;
  const revealed = solution !== null || result?.solutionRevealed || exercise.progress?.solutionRevealed;

  const runTests = async () => {
    setRunning(true);
    setError(null);
    try {
      const response = await runExerciseTests(
        {
          code,
          runtime: exercise.runtime,
          tests: exercise.tests.map(({ id, name, kind, code: c }) => ({ id, name, kind, code: c })),
        },
        8000,
      );
      const outcomes = response.tests ?? [];
      setRun({
        tests: outcomes,
        console: response.console,
        error: errorText(response),
        preview: response.preview,
      });
      setRunCount((n) => n + 1);
      const saved = await recordExerciseRun(
        exercise.id,
        { tests: outcomes.map((o) => ({ id: o.id, passed: o.passed, message: o.message?.slice(0, 2000) })) },
        path,
      );
      if (saved.ok) setResult(saved.data);
      else setError(t.common.unknownError);
    } catch (e) {
      setRun({ tests: [], console: [], error: e instanceof Error ? e.message : String(e) });
    } finally {
      setRunning(false);
    }
  };

  const submitAnswer = () => {
    const answer =
      exercise.type === "multiple_choice"
        ? { selected }
        : exercise.type === "predict_output"
          ? { output }
          : { blanks };
    startTransition(async () => {
      setError(null);
      const response = await submitExerciseAnswer(exercise.id, answer, path);
      if (!response.ok) {
        setError(t.common.unknownError);
        return;
      }
      setResult(response.data);
      setAnswerFeedback(Boolean(response.data.correct));
    });
  };

  const passedCount = run?.tests.filter((x) => x.passed).length ?? 0;

  return (
    <section
      id={`exercise-${exercise.slug}`}
      aria-labelledby={`exercise-${exercise.slug}-title`}
      className="my-8 scroll-mt-20 rounded-lg border border-border"
    >
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-border bg-surface px-4 py-3">
        <FlaskConical className="size-4 text-accent" aria-hidden />
        <h3 id={`exercise-${exercise.slug}-title`} className="font-semibold">
          {exercise.title}
        </h3>
        <Badge>{t.exercise.types[exercise.type as keyof typeof t.exercise.types]}</Badge>
        <Badge>{t.learn.difficulty[exercise.difficulty as keyof typeof t.learn.difficulty]}</Badge>
        <span className="ml-auto inline-flex items-center gap-1.5 text-xs font-medium">
          {status === "passed" ? (
            <>
              <CheckCircle2 className="size-4 text-success" aria-hidden />
              <span className="text-success">{t.exercise.passed}</span>
            </>
          ) : (
            <>
              <CircleDashed className="size-4 text-subtle" aria-hidden />
              <span className="text-subtle">{t.exercise.notPassed}</span>
            </>
          )}
        </span>
      </header>

      <div className="space-y-4 px-4 py-4 sm:px-5">
        {exercise.objective ? <p className="text-sm text-muted">{exercise.objective}</p> : null}
        <div className="text-[0.9375rem]">{prompt}</div>

        {exercise.requirements.length ? (
          <div>
            <p className="text-sm font-semibold">{t.exercise.requirements}</p>
            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm">
              {exercise.requirements.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {isCode ? (
          <>
            <SimpleEditor
              value={code}
              onChange={setCode}
              onRun={runTests}
              label={t.exercise.editorLabel}
              language={
                exercise.runtime === "python" || exercise.runtime === "csharp" ? exercise.runtime : undefined
              }
            />
            <div className="flex flex-wrap gap-2">
              <Button onClick={runTests} loading={running} icon={<Play className="size-4" aria-hidden />}>
                {running ? t.exercise.runningTests : t.exercise.runTests}
              </Button>
              <Button
                variant="ghost"
                icon={<RotateCcw className="size-4" aria-hidden />}
                onClick={() => {
                  if (window.confirm(t.exercise.resetConfirm)) setCode(exercise.starterCode);
                }}
              >
                {t.exercise.reset}
              </Button>
            </div>
            <CompilerNotice language={exercise.runtime} active={running} />
          </>
        ) : null}

        {exercise.type === "multiple_choice" ? (
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm text-muted">{t.check.selectAll}</legend>
            {exercise.options.map((option, i) => (
              <label
                key={i}
                className={clsx(
                  "flex cursor-pointer items-start gap-3 rounded-md border px-3 py-2.5 text-sm transition-colors",
                  selected.includes(i) ? "border-accent bg-accent-soft/60" : "border-border hover:bg-surface",
                )}
              >
                <input
                  type="checkbox"
                  className="mt-0.5 size-4 shrink-0 accent-[var(--accent)]"
                  checked={selected.includes(i)}
                  onChange={(e) =>
                    setSelected((s) => (e.target.checked ? [...s, i] : s.filter((x) => x !== i)))
                  }
                />
                <span className="min-w-0 wrap-anywhere">{option}</span>
              </label>
            ))}
          </fieldset>
        ) : null}

        {exercise.type === "predict_output" ? (
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">{t.exercise.yourOutput}</span>
            <textarea
              value={output}
              readOnly={!hydrated}
              onChange={(e) => setOutput(e.target.value)}
              rows={4}
              spellCheck={false}
              className="block w-full rounded-md border border-code-border bg-code px-3 py-2 font-mono text-sm text-fg outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/30"
            />
          </label>
        ) : null}

        {exercise.type === "fill_blanks" && exercise.options[0] ? (
          <pre className="overflow-x-auto rounded-md border border-code-border bg-code p-3 font-mono text-sm leading-8">
            {exercise.options[0].split("___").map((part, i, parts) => (
              <span key={i}>
                {part}
                {i < parts.length - 1 ? (
                  <input
                    aria-label={format(t.exercise.blank, { number: i + 1 })}
                    value={blanks[i] ?? ""}
                    readOnly={!hydrated}
                    onChange={(e) => setBlanks((b) => b.map((v, j) => (j === i ? e.target.value : v)))}
                    spellCheck={false}
                    className="mx-1 w-28 rounded-sm border border-border-strong bg-bg px-1.5 py-0.5 font-mono text-sm text-fg outline-none focus-visible:border-accent"
                  />
                ) : null}
              </span>
            ))}
          </pre>
        ) : null}

        {!isCode ? (
          <Button onClick={submitAnswer} loading={pending}>
            {t.exercise.submit}
          </Button>
        ) : null}

        {error ? <Alert tone="danger">{error}</Alert> : null}

        {answerFeedback !== null ? (
          <Alert tone={answerFeedback ? "success" : "warning"}>
            {answerFeedback ? t.exercise.correctAnswer : t.exercise.wrongAnswer}
            {result && result.xpAwarded > 0
              ? ` ${format(t.exercise.xpAwarded, { xp: result.xpAwarded })}`
              : null}
          </Alert>
        ) : null}

        {run ? (
          <div className="overflow-hidden rounded-md border border-border" aria-live="polite">
            <p className="border-b border-border bg-surface px-3 py-2 text-sm font-medium">
              {t.exercise.resultsLabel}:{" "}
              {format(t.exercise.testsPassed, { passed: passedCount, total: run.tests.length })}
              {result && result.xpAwarded > 0 ? (
                <span className="ml-2 text-success">
                  {format(t.exercise.xpAwarded, { xp: result.xpAwarded })}
                </span>
              ) : null}
            </p>
            <ul className="divide-y divide-border">
              {run.tests.map((test) => {
                const spec = exercise.tests.find((x) => x.id === test.id);
                return (
                  <li key={test.id} className="px-3 py-2 text-sm">
                    <div className="flex items-start gap-2">
                      {test.passed ? (
                        <CheckCircle2
                          className="mt-0.5 size-4 shrink-0 text-success"
                          aria-label={t.check.correct}
                        />
                      ) : (
                        <XCircle
                          className="mt-0.5 size-4 shrink-0 text-danger"
                          aria-label={t.check.incorrect}
                        />
                      )}
                      <span className="min-w-0">
                        {test.name}
                        {spec && !spec.mandatory ? (
                          <Badge className="ml-2">{t.exercise.optional}</Badge>
                        ) : null}
                      </span>
                    </div>
                    {!test.passed && test.message ? (
                      <div className="mt-1.5 ml-6 space-y-1 font-mono text-xs">
                        <p className="text-danger">{test.message}</p>
                        {test.expected !== undefined ? (
                          <p>
                            <span className="text-subtle">{t.exercise.expected}: </span>
                            {test.expected}
                          </p>
                        ) : null}
                        {test.actual !== undefined ? (
                          <p>
                            <span className="text-subtle">{t.exercise.actual}: </span>
                            {test.actual}
                          </p>
                        ) : null}
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
            {run.console.length || run.error ? (
              <ConsoleOutput output={{ entries: run.console, error: run.error }} label={t.code.output} />
            ) : null}
            {run.preview ? <ReactPreview key={runCount} body={run.preview} /> : null}
          </div>
        ) : null}

        {revealed && !solution ? <p className="text-xs text-subtle">{t.exercise.noXpSolution}</p> : null}

        <div className="space-y-2 border-t border-border pt-4">
          {exercise.hints.slice(0, hintsShown).map((hint, i) => (
            <div key={i} className="flex gap-2 rounded-md bg-surface px-3 py-2 text-sm">
              <Lightbulb className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
              <p>
                <span className="font-medium">{format(t.exercise.hintLabel, { number: i + 1 })}: </span>
                {hint}
              </p>
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            {hintsShown < exercise.hints.length ? (
              <Button
                variant="secondary"
                size="sm"
                icon={<Lightbulb className="size-4" aria-hidden />}
                onClick={() => setHintsShown((n) => n + 1)}
              >
                {format(t.exercise.hint, { number: hintsShown + 1 })}
              </Button>
            ) : null}
            {!solution ? (
              <Button
                variant="ghost"
                size="sm"
                icon={<Eye className="size-4" aria-hidden />}
                onClick={() => setConfirmSolution(true)}
              >
                {t.exercise.showSolution}
              </Button>
            ) : null}
          </div>
        </div>

        {solution ? (
          <div className="rounded-md border border-border">
            <p className="border-b border-border bg-surface px-3 py-2 text-sm font-semibold">
              {t.exercise.solution}
            </p>
            {solution.solutionCode ? (
              <pre className="overflow-x-auto border-b border-border bg-code p-3 font-mono text-xs leading-relaxed">
                {solution.solutionCode}
              </pre>
            ) : null}
            <div className="px-3 py-2 text-sm">
              <p className="font-medium">{t.exercise.explanation}</p>
              <ClientDoc doc={documentSchema.safeParse(solution.explanation).data ?? { blocks: [] }} />
            </div>
          </div>
        ) : null}
      </div>

      <Dialog
        open={confirmSolution}
        onClose={() => setConfirmSolution(false)}
        title={t.exercise.showSolution}
        closeLabel={t.common.close}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmSolution(false)}>
              {t.common.cancel}
            </Button>
            <Button
              loading={pending}
              onClick={() =>
                startTransition(async () => {
                  const response = await revealSolution(exercise.id);
                  if (response.ok) setSolution(response.data);
                  else setError(t.common.unknownError);
                  setConfirmSolution(false);
                })
              }
            >
              {t.exercise.showSolution}
            </Button>
          </>
        }
      >
        <p className="text-sm">{t.exercise.solutionWarning}</p>
      </Dialog>
    </section>
  );
}
