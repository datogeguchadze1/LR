import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/feedback";
import { BlockRenderer } from "@/features/content/block-renderer";
import { startExam } from "@/features/exams/actions";
import { PracticalExam } from "@/features/exams/practical-exam";
import { getExamDetail, getPracticalTasks } from "@/features/exams/queries";
import { requireUserPage } from "@/lib/auth/guards";
import { format } from "@/lib/i18n/format";
import { getDictionary, getLocale } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Exam" };

export default async function ExamPage({ params }: PageProps<"/exams/[slug]">) {
  const [{ slug }, user, locale] = await Promise.all([params, requireUserPage(), getLocale()]);
  const [t, detail] = await Promise.all([getDictionary(locale), getExamDetail(slug, locale, user.id)]);
  if (!detail) notFound();
  const { exam, attempts } = detail;
  const e = t.exams;
  const dateFormat = new Intl.DateTimeFormat(locale === "ka" ? "ka-GE" : "en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  });
  const open = attempts.find((a) => !a.submittedAt);

  const tasks = exam.kind === "practical" ? await getPracticalTasks(exam.id, locale) : [];
  const prompts = Object.fromEntries(
    tasks.map((task) => [task.id, <BlockRenderer key={task.id} doc={task.prompt} />]),
  );

  return (
    <main id="main" className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6">
      <Link href="/exams" className="text-sm text-subtle hover:text-fg">
        {e.backToExams}
      </Link>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Badge>{e.kinds[exam.kind]}</Badge>
        {exam.passed ? <Badge tone="success">{e.passed}</Badge> : null}
      </div>
      <h1 className="mt-2 text-2xl font-semibold tracking-[-0.01em]">{exam.title}</h1>
      <p className="mt-2 text-muted">{exam.description}</p>
      <p className="mt-3 text-sm text-subtle">
        {exam.kind === "practical"
          ? format(e.tasks, { count: exam.taskCount })
          : format(e.questions, { count: exam.questionCount })}
        {" · "}
        {format(e.passThreshold, { threshold: exam.passThreshold })}
        {" · "}
        {e.noTimeLimit}
        {exam.bestScore !== null ? ` · ${format(e.bestScore, { score: Math.round(exam.bestScore) })}` : ""}
      </p>

      {exam.kind === "practical" ? (
        <div className="mt-8">
          <PracticalExam examId={exam.id} slug={exam.slug} tasks={tasks} prompts={prompts} />
        </div>
      ) : (
        <div className="mt-6 flex flex-wrap gap-3">
          {open ? (
            <Link
              href={`/exams/${exam.slug}/attempt/${open.id}`}
              className="inline-flex h-11 items-center rounded-md bg-accent px-5 text-[0.9375rem] font-medium text-accent-fg hover:bg-accent-hover"
            >
              {e.resume}
            </Link>
          ) : null}
          <form action={startExam.bind(null, exam.id, exam.slug)}>
            <Button type="submit" size="lg" variant={open ? "secondary" : "primary"}>
              {attempts.length ? e.startAgain : e.start}
            </Button>
          </form>
        </div>
      )}

      <section aria-labelledby="history-title" className="mt-10">
        <h2 id="history-title" className="text-base font-semibold">
          {e.history}
        </h2>
        {attempts.length === 0 ? (
          <p className="mt-2 text-sm text-muted">{e.noHistory}</p>
        ) : (
          <table className="mt-3 w-full text-left text-sm">
            <tbody className="divide-y divide-border">
              {attempts.map((a) => (
                <tr key={a.id}>
                  <td className="py-2 pr-4 text-muted">
                    {dateFormat.format(new Date(a.submittedAt ?? a.startedAt))}
                  </td>
                  <td className="py-2 pr-4 tabular-nums">
                    {a.score !== null ? `${Math.round(a.score)}%` : "-"}
                  </td>
                  <td className="py-2 pr-4">
                    {a.submittedAt === null ? (
                      <Badge tone="info">{e.inProgress}</Badge>
                    ) : a.passed ? (
                      <Badge tone="success">{e.passed}</Badge>
                    ) : (
                      <Badge tone="warning">{t.dashboard.notPassed}</Badge>
                    )}
                  </td>
                  <td className="py-2 text-right">
                    {exam.kind !== "practical" ? (
                      <Link
                        href={`/exams/${exam.slug}/attempt/${a.id}`}
                        className="text-accent hover:underline"
                      >
                        {a.submittedAt ? e.result : e.resume}
                      </Link>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  );
}
