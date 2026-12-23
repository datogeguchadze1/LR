"use client";

import { CheckCircle2, Play, XCircle } from "lucide-react";
import { useState, useTransition, type ReactNode } from "react";
import { SimpleEditor } from "@/components/editor/simple-editor";
import { Button } from "@/components/ui/button";
import { Alert, Badge } from "@/components/ui/feedback";
import { CompilerNotice } from "@/features/runner/compiler-notice";
import { errorText, runTests } from "@/features/runner/run";
import type { TestOutcome } from "@/features/runner/worker-main";
import { format } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/client";
import { submitPracticalExam, type PracticalResult } from "./actions";
import type { PracticalTask } from "./queries";

type TaskState = { code: string; outcomes: TestOutcome[] | null; error?: string; running: boolean };

export function PracticalExam({
  examId,
  slug,
  tasks,
  prompts,
}: {
  examId: string;
  slug: string;
  tasks: PracticalTask[];
  prompts: Record<string, ReactNode>;
}) {
  const { t } = useI18n();
  const [state, setState] = useState<Record<string, TaskState>>(() =>
    Object.fromEntries(
      tasks.map((task) => [task.id, { code: task.starterCode, outcomes: null, running: false }]),
    ),
  );
  const [result, setResult] = useState<PracticalResult | null>(null);
  const [pending, start] = useTransition();

  const update = (id: string, patch: Partial<TaskState>) =>
    setState((s) => ({ ...s, [id]: { ...s[id], ...patch } }));

  const run = async (task: PracticalTask) => {
    update(task.id, { running: true, error: undefined });
    try {
      const response = await runTests(
        {
          code: state[task.id].code,
          runtime: task.runtime,
          tests: task.tests.map(({ id, name, kind, code }) => ({ id, name, kind, code })),
        },
        8000,
      );
      update(task.id, {
        outcomes: response.tests ?? [],
        error: errorText(response),
        running: false,
      });
    } catch (e) {
      update(task.id, { outcomes: [], error: e instanceof Error ? e.message : String(e), running: false });
    }
  };

  const submit = () =>
    start(async () => {
      const results = Object.fromEntries(
        tasks.map((task) => [
          task.id,
          { tests: (state[task.id].outcomes ?? []).map((o) => ({ id: o.id, passed: o.passed })) },
        ]),
      );
      setResult(await submitPracticalExam(examId, slug, results));
    });

  return (
    <div className="space-y-6">
      <Alert tone="info">{t.exams.practicalLead}</Alert>
      {tasks.map((task, i) => {
        const s = state[task.id];
        const passed = s.outcomes?.filter((o) => o.passed).length ?? 0;
        return (
          <section
            key={task.id}
            aria-labelledby={`task-${task.id}`}
            className="rounded-lg border border-border"
          >
            <header className="flex items-center gap-3 border-b border-border bg-surface px-4 py-3">
              <span className="font-mono text-sm text-subtle">{i + 1}.</span>
              <h2 id={`task-${task.id}`} className="font-semibold">
                {task.title}
              </h2>
            </header>
            <div className="space-y-3 px-4 py-4">
              <div className="text-[0.9375rem]">{prompts[task.id]}</div>
              <SimpleEditor
                value={s.code}
                onChange={(code) => update(task.id, { code })}
                onRun={() => run(task)}
                label={t.exercise.editorLabel}
                language={task.runtime === "python" || task.runtime === "csharp" ? task.runtime : undefined}
              />
              <Button
                onClick={() => run(task)}
                loading={s.running}
                icon={<Play className="size-4" aria-hidden />}
              >
                {t.exercise.runTests}
              </Button>
              <CompilerNotice language={task.runtime} active={s.running} />
              {s.outcomes ? (
                <div className="rounded-md border border-border" aria-live="polite">
                  <p className="border-b border-border bg-surface px-3 py-2 text-sm font-medium">
                    {format(t.exercise.testsPassed, { passed, total: s.outcomes.length })}
                  </p>
                  <ul className="divide-y divide-border text-sm">
                    {s.outcomes.map((o) => (
                      <li key={o.id} className="flex items-start gap-2 px-3 py-2">
                        {o.passed ? (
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
                        <span>
                          {o.name}
                          {!task.tests.find((x) => x.id === o.id)?.mandatory ? (
                            <Badge className="ml-2">{t.exercise.optional}</Badge>
                          ) : null}
                          {!o.passed && o.message ? (
                            <span className="block font-mono text-xs text-danger">{o.message}</span>
                          ) : null}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {s.error ? <p className="px-3 py-2 font-mono text-xs text-danger">{s.error}</p> : null}
                </div>
              ) : null}
            </div>
          </section>
        );
      })}
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={submit} loading={pending}>
          {t.exams.submit}
        </Button>
        {result ? (
          result.ok ? (
            <Alert tone={result.data.passed ? "success" : "warning"}>
              {result.data.passed
                ? `${t.exams.practicalPassed}${result.data.xpAwarded ? ` ${format(t.exercise.xpAwarded, { xp: result.data.xpAwarded })}` : ""}`
                : format(t.exams.practicalFailed, { count: result.data.failingTests })}
            </Alert>
          ) : (
            <Alert tone="danger">{t.common.unknownError}</Alert>
          )
        ) : null}
      </div>
    </div>
  );
}
