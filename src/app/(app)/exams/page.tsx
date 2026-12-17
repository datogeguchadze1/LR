import { CheckCircle2, Infinity as InfinityIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Badge, EmptyState } from "@/components/ui/feedback";
import { listExams } from "@/features/exams/queries";
import { requireUserPage } from "@/lib/auth/guards";
import { format } from "@/lib/i18n/format";
import { getDictionary, getLocale } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Exams" };

export default async function ExamsPage() {
  const [user, locale] = await Promise.all([requireUserPage(), getLocale()]);
  const [t, exams] = await Promise.all([getDictionary(locale), listExams(locale, user.id)]);
  const e = t.exams;

  return (
    <main id="main" className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-[-0.01em]">{e.title}</h1>
      <p className="mt-2 max-w-3xl text-muted">{e.lead}</p>
      {exams.length === 0 ? (
        <EmptyState className="mt-8" title={e.empty} />
      ) : (
        <ul className="mt-8 divide-y divide-border rounded-lg border border-border">
          {exams.map((exam) => (
            <li key={exam.id}>
              <Link
                href={`/exams/${exam.slug}`}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-4 hover:bg-surface sm:px-5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={exam.kind === "final" ? "info" : "neutral"}>{e.kinds[exam.kind]}</Badge>
                    <span className="font-semibold">{exam.title}</span>
                  </div>
                  <p className="mt-1 text-sm text-muted">
                    {exam.directionTitle ? `${exam.directionTitle} · ` : ""}
                    {exam.kind === "practical"
                      ? format(e.tasks, { count: exam.taskCount })
                      : format(e.questions, { count: exam.questionCount })}
                    {" · "}
                    {format(e.passThreshold, { threshold: exam.passThreshold })}
                  </p>
                </div>
                <div className="text-right text-sm">
                  {exam.passed ? (
                    <span className="inline-flex items-center gap-1 font-medium text-success">
                      <CheckCircle2 className="size-4" aria-hidden />
                      {e.passed}
                    </span>
                  ) : null}
                  <p className="text-xs text-subtle">
                    {exam.bestScore !== null
                      ? format(e.bestScore, { score: Math.round(exam.bestScore) })
                      : e.notAttempted}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 flex items-center gap-1.5 text-xs text-subtle">
        <InfinityIcon className="size-3.5" aria-hidden />
        {e.noTimeLimit}
      </p>
    </main>
  );
}
