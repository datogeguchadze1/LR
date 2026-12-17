"use client";

import { CheckCircle2, Circle } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/client";
import { markLessonRead, recordLessonVisit } from "./actions";

/** Records the visit once per mount (for "recently visited" and "continue learning"). */
export function VisitTracker({ lessonId }: { lessonId: string }) {
  const sent = useRef<string | null>(null);
  useEffect(() => {
    if (sent.current === lessonId) return;
    sent.current = lessonId;
    void recordLessonVisit(lessonId);
  }, [lessonId]);
  return null;
}

export function CompletionPanel({
  lessonId,
  rule,
  progress,
  hasKnowledgeCheck,
}: {
  lessonId: string;
  rule: { read?: boolean; knowledgeCheck?: boolean; exercises?: "all" | string[] };
  progress: { readAt: string | null; knowledgeCheckPassedAt: string | null; completedAt: string | null };
  hasKnowledgeCheck: boolean;
}) {
  const { t } = useI18n();
  const path = usePathname();
  const [pending, start] = useTransition();

  const items = [
    rule.read ? { label: t.learn.completionRead, done: Boolean(progress.readAt) } : null,
    rule.knowledgeCheck && hasKnowledgeCheck
      ? { label: t.learn.completionKnowledgeCheck, done: Boolean(progress.knowledgeCheckPassedAt) }
      : null,
    rule.exercises ? { label: t.learn.completionExercises, done: Boolean(progress.completedAt) } : null,
  ].filter((x): x is { label: string; done: boolean } => x !== null);

  return (
    <section
      className="mt-12 rounded-lg border border-border bg-surface px-5 py-4"
      aria-labelledby="completion-title"
    >
      {progress.completedAt ? (
        <p id="completion-title" className="flex items-center gap-2 font-semibold text-success">
          <CheckCircle2 className="size-5" aria-hidden />
          {t.learn.lessonCompleted}
        </p>
      ) : (
        <>
          <p id="completion-title" className="font-semibold">
            {t.learn.completionTitle}
          </p>
          <ul className="mt-2 space-y-1.5 text-sm">
            {items.map((item) => (
              <li key={item.label} className="flex items-center gap-2">
                {item.done ? (
                  <CheckCircle2 className="size-4 text-success" aria-hidden />
                ) : (
                  <Circle className="size-4 text-subtle" aria-hidden />
                )}
                <span className={item.done ? "text-muted line-through" : undefined}>{item.label}</span>
              </li>
            ))}
          </ul>
          {rule.read && !progress.readAt ? (
            <Button
              className="mt-4"
              loading={pending}
              onClick={() => start(() => markLessonRead(lessonId, path).then(() => undefined))}
            >
              {t.learn.markRead}
            </Button>
          ) : null}
        </>
      )}
    </section>
  );
}
