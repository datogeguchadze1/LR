"use client";

import { CheckCircle2, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/feedback";
import type { TestOutcome } from "@/features/runner/worker-main";
import { useI18n } from "@/lib/i18n/client";

/** The results of a test run, used by exercises and guided projects. */
export function TestList({
  outcomes,
  isOptional,
}: {
  outcomes: TestOutcome[];
  isOptional: (id: string) => boolean;
}) {
  const { t } = useI18n();
  return (
    <ul className="divide-y divide-border">
      {outcomes.map((test) => (
        <li key={test.id} className="px-3 py-2 text-sm">
          <div className="flex items-start gap-2">
            {test.passed ? (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-label={t.check.correct} />
            ) : (
              <XCircle className="mt-0.5 size-4 shrink-0 text-danger" aria-label={t.check.incorrect} />
            )}
            <span className="min-w-0">
              {test.name}
              {isOptional(test.id) ? <Badge className="ml-2">{t.exercise.optional}</Badge> : null}
            </span>
          </div>
          {!test.passed && test.message ? (
            <div className="mt-1.5 ml-6 space-y-1 font-mono text-xs wrap-anywhere">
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
      ))}
    </ul>
  );
}
