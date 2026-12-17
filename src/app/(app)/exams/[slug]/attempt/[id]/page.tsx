import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { startExam } from "@/features/exams/actions";
import { AttemptForm } from "@/features/exams/attempt-form";
import { getAttempt, listExams } from "@/features/exams/queries";
import { requireUserPage } from "@/lib/auth/guards";
import { format } from "@/lib/i18n/format";
import { getDictionary, getLocale } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Exam attempt" };

export default async function AttemptPage({ params }: PageProps<"/exams/[slug]/attempt/[id]">) {
  const [{ slug, id }, user, locale] = await Promise.all([params, requireUserPage(), getLocale()]);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [t, attempt, exams] = await Promise.all([
    getDictionary(locale),
    getAttempt(id, locale, user.id),
    listExams(locale, user.id),
  ]);
  const exam = exams.find((e) => e.slug === slug);
  if (!attempt || !exam || attempt.examId !== exam.id) notFound();
  const e = t.exams;
  const correct = attempt.results?.filter((r) => r.correct).length ?? 0;

  return (
    <main id="main" className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <Link href={`/exams/${exam.slug}`} className="text-sm text-subtle hover:text-fg">
        {exam.title}
      </Link>
      <h1 className="mt-2 text-2xl font-semibold tracking-[-0.01em]">{exam.title}</h1>
      <p className="mt-1 text-sm text-subtle">
        {format(e.passThreshold, { threshold: exam.passThreshold })} · {e.noTimeLimit}
      </p>

      {attempt.submitted && attempt.score !== null ? (
        <Alert
          className="mt-6"
          tone={attempt.passed ? "success" : "warning"}
          title={format(e.score, {
            correct,
            total: attempt.questions.length,
            score: Math.round(attempt.score),
          })}
        >
          {attempt.passed ? e.passedMessage : format(e.failedMessage, { threshold: exam.passThreshold })}
        </Alert>
      ) : null}

      <div className="mt-6">
        <AttemptForm
          attemptId={attempt.id}
          slug={exam.slug}
          questions={attempt.questions}
          results={attempt.results}
        />
      </div>

      {attempt.submitted ? (
        <form action={startExam.bind(null, exam.id, exam.slug)} className="mt-6">
          <Button type="submit">{e.startAgain}</Button>
        </form>
      ) : null}
    </main>
  );
}
