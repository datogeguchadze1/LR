"use client";

import { clsx } from "clsx";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Circle,
  CircleDot,
  Eye,
  Lightbulb,
  Lock,
  Play,
  RotateCcw,
} from "lucide-react";
import { useState, useTransition, type ReactNode } from "react";
import { SimpleEditor } from "@/components/editor/simple-editor";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Alert, ProgressBar } from "@/components/ui/feedback";
import { ConsoleOutput } from "@/features/content/code-block";
import { TestList } from "@/features/learn/test-list";
import { CompilerNotice } from "@/features/runner/compiler-notice";
import { ReactPreview } from "@/features/runner/react-preview";
import { errorText, runTests } from "@/features/runner/run";
import type { ConsoleEntry, TestOutcome } from "@/features/runner/worker-main";
import { format } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/client";
import { useAutosave } from "@/lib/use-autosave";
import { recordProjectRun, revealProjectSolution, saveProjectCode } from "./actions";
import { reachedStep, stepPassed, toResults, type StepTest } from "./steps";

type Step = { title: string; body: ReactNode; hints: string[]; tests: StepTest[] };

type RunState = {
  outcomes: TestOutcome[];
  console: ConsoleEntry[];
  error?: string;
  preview?: string;
  count: number;
};

export type GuidedProjectProps = {
  id: string;
  runtime: string;
  starter: string;
  steps: Step[];
  progress: { code: string | null; lastResult: unknown; passed: boolean; solutionRevealed: boolean } | null;
};

export function GuidedProject({ id, runtime, starter, steps, progress }: GuidedProjectProps) {
  const { t } = useI18n();
  const g = t.guided;

  const [code, setCode] = useState(progress?.code ?? starter);
  const [results, setResults] = useState(() => toResults(progress?.lastResult));
  const [reached, setReached] = useState(() => reachedStep(steps, toResults(progress?.lastResult)));
  const [open, setOpen] = useState(reached);
  const [run, setRun] = useState<RunState | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [xp, setXp] = useState(0);
  const [hintsShown, setHintsShown] = useState<Record<number, number>>({});
  const [revealed, setRevealed] = useState(progress?.solutionRevealed ?? false);
  const [askSolution, setAskSolution] = useState(false);
  const [solution, setSolution] = useState<{ step: number; code: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const { status, queue, retry } = useAutosave<string>(async (value) => ({
    ok: (await saveProjectCode(id, value)).ok,
  }));

  const change = (value: string) => {
    setCode(value);
    queue(value);
  };

  const passed = steps.map((step) => stepPassed(step.tests, results));
  const doneCount = passed.filter(Boolean).length;
  const complete = doneCount === steps.length;
  const step = steps[open];

  const runAll = async () => {
    setRunning(true);
    setError(null);
    void retry();
    try {
      const tests = steps.slice(0, reached + 1).flatMap((s) => s.tests);
      const response = await runTests(
        {
          code,
          runtime,
          tests: tests.map(({ id: testId, name, kind, code: c }) => ({ id: testId, name, kind, code: c })),
        },
        10_000,
      );
      const outcomes = response.tests ?? [];
      const now = Object.fromEntries(outcomes.map((o) => [o.id, o.passed]));
      setResults(now);
      setReached((before) => Math.max(before, reachedStep(steps, now)));
      setRun((before) => ({
        outcomes,
        console: response.console,
        error: errorText(response),
        preview: response.preview,
        count: (before?.count ?? 0) + 1,
      }));
      const saved = await recordProjectRun(id, {
        tests: outcomes.map((o) => ({ id: o.id, passed: o.passed, message: o.message?.slice(0, 500) })),
      });
      if (!saved.ok) setError(t.common.unknownError);
      else if (saved.data.xpAwarded > 0) setXp(saved.data.xpAwarded);
    } catch (e) {
      setRun((before) => ({
        outcomes: [],
        console: [],
        error: e instanceof Error ? e.message : String(e),
        count: (before?.count ?? 0) + 1,
      }));
    } finally {
      setRunning(false);
    }
  };

  const ownIds = new Set(step.tests.map((x) => x.id));
  const own = run?.outcomes.filter((o) => ownIds.has(o.id)) ?? [];
  // Tests of other steps are only worth showing when they fail. A step that has just opened has not run yet.
  const elsewhere = run?.outcomes.filter((o) => !ownIds.has(o.id) && !o.passed) ?? [];
  const optional = new Set(steps.flatMap((s) => s.tests.filter((x) => !x.mandatory).map((x) => x.id)));

  const saveText =
    status.state === "saving"
      ? g.saving
      : status.state === "saved"
        ? g.saved
        : status.state === "error"
          ? g.saveFailed
          : null;

  return (
    <div className="mt-8 grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div>
        <ProgressBar
          value={doneCount}
          max={steps.length}
          label={format(g.steps, { done: doneCount, total: steps.length })}
        />
        <p className="mt-1.5 text-xs text-subtle">
          {format(g.steps, { done: doneCount, total: steps.length })}
        </p>

        <ol className="mt-4 divide-y divide-border overflow-hidden rounded-lg border border-border">
          {steps.map((s, i) => {
            const locked = i > reached;
            const active = i === open;
            return (
              <li key={i}>
                <h3>
                  <button
                    type="button"
                    id={`step-${i + 1}-button`}
                    onClick={() => setOpen(i)}
                    disabled={locked}
                    aria-expanded={active}
                    aria-controls={active ? `step-${i + 1}` : undefined}
                    className={clsx(
                      "flex w-full items-start gap-3 px-4 py-3 text-left text-sm font-medium",
                      active ? "bg-surface" : "hover:bg-surface",
                      locked && "cursor-not-allowed text-subtle hover:bg-transparent",
                    )}
                  >
                    {passed[i] ? (
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-label={g.stepDone} />
                    ) : locked ? (
                      <Lock className="mt-0.5 size-4 shrink-0" aria-label={g.stepLocked} />
                    ) : active ? (
                      <CircleDot className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
                    ) : (
                      <Circle className="mt-0.5 size-4 shrink-0 text-border-strong" aria-hidden />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="text-subtle">{i + 1}. </span>
                      {s.title}
                    </span>
                    {!locked ? (
                      <ChevronDown
                        className={clsx("mt-0.5 size-4 shrink-0 text-subtle", active && "rotate-180")}
                        aria-hidden
                      />
                    ) : null}
                  </button>
                </h3>
                {active ? (
                  <div id={`step-${i + 1}`} className="border-t border-border px-4 pt-1 pb-4">
                    <div className="text-[0.9375rem] leading-relaxed">{s.body}</div>
                    <div className="space-y-2 border-t border-border pt-4">
                      {s.hints.slice(0, hintsShown[i] ?? 0).map((hint, h) => (
                        <div key={h} className="flex gap-2 rounded-md bg-surface px-3 py-2 text-sm">
                          <Lightbulb className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
                          <p className="min-w-0 wrap-anywhere">
                            <span className="font-medium">
                              {format(t.exercise.hintLabel, { number: h + 1 })}:{" "}
                            </span>
                            {hint}
                          </p>
                        </div>
                      ))}
                      <div className="flex flex-wrap gap-2">
                        {(hintsShown[i] ?? 0) < s.hints.length ? (
                          <Button
                            variant="secondary"
                            size="sm"
                            icon={<Lightbulb className="size-4" aria-hidden />}
                            onClick={() => setHintsShown((h) => ({ ...h, [i]: (h[i] ?? 0) + 1 }))}
                          >
                            {format(t.exercise.hint, { number: (hintsShown[i] ?? 0) + 1 })}
                          </Button>
                        ) : null}
                        {solution?.step !== i ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            icon={<Eye className="size-4" aria-hidden />}
                            onClick={() => setAskSolution(true)}
                          >
                            {g.showSolution}
                          </Button>
                        ) : null}
                      </div>
                    </div>
                    {solution?.step === i ? (
                      <div className="mt-4 rounded-md border border-border">
                        <p className="border-b border-border bg-surface px-3 py-2 text-sm font-semibold">
                          {g.solutionTitle}
                        </p>
                        <pre className="max-h-96 overflow-auto border-b border-border bg-code p-3 font-mono text-xs leading-relaxed">
                          {solution.code}
                        </pre>
                        <div className="px-3 py-2">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              if (window.confirm(g.useSolutionConfirm)) change(solution.code);
                            }}
                          >
                            {g.useSolution}
                          </Button>
                        </div>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>
        {revealed ? <p className="mt-3 text-xs text-subtle">{g.noXp}</p> : null}
      </div>

      <div className="space-y-4">
        <div className="overflow-y-auto rounded-md lg:max-h-[65vh]">
          <SimpleEditor
            value={code}
            onChange={change}
            onRun={runAll}
            label={t.exercise.editorLabel}
            minRows={16}
            language={runtime === "python" || runtime === "csharp" ? runtime : undefined}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={runAll} loading={running} icon={<Play className="size-4" aria-hidden />}>
            {running ? t.exercise.runningTests : g.runTests}
          </Button>
          <Button
            variant="ghost"
            icon={<RotateCcw className="size-4" aria-hidden />}
            onClick={() => {
              if (window.confirm(g.resetConfirm)) change(starter);
            }}
          >
            {t.exercise.reset}
          </Button>
          <span
            role="status"
            className={clsx("text-xs", status.state === "error" ? "text-danger" : "text-subtle")}
          >
            {saveText}
          </span>
        </div>
        <CompilerNotice language={runtime} active={running} />
        {error ? <Alert tone="danger">{error}</Alert> : null}

        <div aria-live="polite" className="space-y-4">
          {run && complete ? (
            <Alert tone="success">
              {g.complete}
              {xp > 0 ? ` ${format(t.exercise.xpAwarded, { xp })}` : null}
            </Alert>
          ) : run && passed[open] && elsewhere.length === 0 && open < reached ? (
            <Alert tone="success">
              <span className="flex flex-wrap items-center gap-x-4 gap-y-2">
                {format(g.stepComplete, { number: open + 1 })}
                <Button
                  size="sm"
                  icon={<ArrowRight className="size-4" aria-hidden />}
                  onClick={() => setOpen(open + 1)}
                >
                  {format(g.nextStep, { number: open + 2 })}
                </Button>
              </span>
            </Alert>
          ) : null}
          {run && elsewhere.length > 0 ? (
            <div className="overflow-hidden rounded-md border border-border">
              <p className="border-b border-border bg-surface px-3 py-2 text-sm font-medium">{g.broken}</p>
              <TestList outcomes={elsewhere} isOptional={(testId) => optional.has(testId)} />
            </div>
          ) : null}
          {run ? (
            <div className="overflow-hidden rounded-md border border-border">
              {own.length ? (
                <>
                  <p className="border-b border-border bg-surface px-3 py-2 text-sm font-medium">
                    {format(g.step, { number: open + 1 })}:{" "}
                    {format(t.exercise.testsPassed, {
                      passed: own.filter((o) => o.passed).length,
                      total: own.length,
                    })}
                  </p>
                  <TestList outcomes={own} isOptional={(testId) => optional.has(testId)} />
                </>
              ) : null}
              <ConsoleOutput output={{ entries: run.console, error: run.error }} label={t.code.output} />
              {run.preview ? <ReactPreview key={run.count} body={run.preview} /> : null}
            </div>
          ) : null}
        </div>
      </div>

      <Dialog
        open={askSolution}
        onClose={() => setAskSolution(false)}
        title={g.showSolution}
        closeLabel={t.common.close}
        footer={
          <>
            <Button variant="secondary" onClick={() => setAskSolution(false)}>
              {t.common.cancel}
            </Button>
            <Button
              loading={pending}
              onClick={() =>
                startTransition(async () => {
                  const response = await revealProjectSolution(id, open + 1);
                  if (response.ok) {
                    setSolution({ step: open, code: response.data });
                    setRevealed(true);
                  } else setError(t.common.unknownError);
                  setAskSolution(false);
                })
              }
            >
              {t.exercise.showSolution}
            </Button>
          </>
        }
      >
        <p className="text-sm">{g.solutionWarning}</p>
      </Dialog>
    </div>
  );
}
