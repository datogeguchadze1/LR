import { ArrowRight, CheckCircle2, Circle, History, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { LinkButton } from "@/components/ui/button";
import { Badge, EmptyState, ProgressBar } from "@/components/ui/feedback";
import { getDashboard, type LessonLink } from "@/features/dashboard/queries";
import { levelProgress } from "@/features/progress/levels";
import { requireUserPage } from "@/lib/auth/guards";
import { format } from "@/lib/i18n/format";
import { getDictionary, getLocale } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Dashboard" };

function Card({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-lg border border-border bg-bg p-5 ${className ?? ""}`}>
      <h2 className="text-sm font-semibold text-subtle">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function LessonRow({ lesson, trailing }: { lesson: LessonLink; trailing?: ReactNode }) {
  return (
    <Link
      href={`/learn/${lesson.directionSlug}/${lesson.slug}`}
      className="group flex items-center gap-3 rounded-md px-2 py-2 hover:bg-surface"
    >
      {lesson.completed ? (
        <CheckCircle2 className="size-4 shrink-0 text-success" aria-hidden />
      ) : (
        <Circle className="size-4 shrink-0 text-border-strong" aria-hidden />
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium group-hover:text-accent">{lesson.title}</span>
        <span className="block truncate text-xs text-subtle">{lesson.directionTitle}</span>
      </span>
      {trailing}
    </Link>
  );
}

export default async function DashboardPage() {
  const [user, locale] = await Promise.all([requireUserPage(), getLocale()]);
  const [t, data] = await Promise.all([getDictionary(locale), getDashboard(locale, user.id)]);
  const d = t.dashboard;
  const progress = levelProgress(data.xp);
  const firstName = user.displayName.split(" ")[0];
  const dateFormat = new Intl.DateTimeFormat(locale === "ka" ? "ka-GE" : "en-GB", { dateStyle: "medium" });

  const stats = [
    { label: d.lessonsDone, value: `${data.lessonsCompleted} / ${data.lessonsTotal}` },
    { label: d.directionsStarted, value: data.directionsStarted },
    { label: d.directionsDone, value: data.directionsCompleted },
    { label: d.examsPassed, value: data.examsPassed },
  ];

  return (
    <main id="main" className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-[-0.01em]">
        {format(data.recent.length ? d.welcome : d.welcomeNew, { name: firstName })}
      </h1>
      <p className="mt-1 text-muted">{d.lead}</p>

      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-3">
        <Card title={d.continueLearning} className="lg:col-span-2">
          {data.continueLesson || data.recommended ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {data.continueLesson ? (
                <div>
                  <p className="text-xs font-medium text-subtle">{d.continueLearning}</p>
                  <p className="mt-1 font-semibold">{data.continueLesson.title}</p>
                  <p className="text-sm text-muted">{data.continueLesson.directionTitle}</p>
                  <LinkButton
                    href={`/learn/${data.continueLesson.directionSlug}/${data.continueLesson.slug}`}
                    className="mt-3"
                    icon={<ArrowRight className="size-4" aria-hidden />}
                  >
                    {t.learn.continue}
                  </LinkButton>
                </div>
              ) : null}
              {data.recommended ? (
                <div className={data.continueLesson ? "border-border sm:border-l sm:pl-4" : undefined}>
                  <p className="flex items-center gap-1.5 text-xs font-medium text-subtle">
                    <Sparkles className="size-3.5 text-accent" aria-hidden />
                    {d.recommended}
                  </p>
                  <p className="mt-1 font-semibold">{data.recommended.title}</p>
                  <p className="text-sm text-muted">{data.recommended.directionTitle}</p>
                  <LinkButton
                    href={`/learn/${data.recommended.directionSlug}/${data.recommended.slug}`}
                    variant={data.continueLesson ? "secondary" : "primary"}
                    className="mt-3"
                  >
                    {t.learn.start}
                  </LinkButton>
                </div>
              ) : null}
            </div>
          ) : (
            <p className="text-sm text-muted">{data.lessonsTotal > 0 ? d.allDone : d.nothingToContinue}</p>
          )}
        </Card>

        <Card title={d.xp}>
          <p className="text-3xl font-semibold tabular-nums">{format(d.xpTotal, { xp: data.xp.total })}</p>
          <p className="mt-1 text-sm font-medium">{format(d.level, { level: data.xp.level })}</p>
          <ProgressBar
            className="mt-3"
            value={Math.round(progress.ratio * 100)}
            label={format(d.level, { level: data.xp.level })}
          />
          <p className="mt-1.5 text-xs text-subtle">
            {data.xp.nextLevelAt === null
              ? d.maxLevel
              : format(d.toNext, { xp: progress.needed, level: data.xp.level + 1 })}
          </p>
          <p className="mt-3 text-xs text-subtle">{d.xpNote}</p>
        </Card>
      </div>

      <section aria-labelledby="progress-title" className="mt-4 rounded-lg border border-border bg-bg p-5">
        <h2 id="progress-title" className="text-sm font-semibold text-subtle">
          {d.learningProgress}
        </h2>
        <dl className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label}>
              <dt className="text-xs text-subtle">{s.label}</dt>
              <dd className="mt-0.5 text-xl font-semibold tabular-nums">{s.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="mt-4 grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-3">
        <Card title={d.curriculum} className="lg:col-span-2">
          {data.directions.length ? (
            <ul className="divide-y divide-border">
              {data.directions.map((dir) => (
                <li key={dir.id}>
                  <Link
                    href={`/learn/${dir.slug}`}
                    className="flex items-center gap-4 py-2.5 hover:text-accent"
                  >
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{dir.title}</span>
                    {dir.kind === "specialization" ? <Badge>{t.learn.specializations}</Badge> : null}
                    {dir.lessonCount ? (
                      <span className="flex w-28 shrink-0 items-center gap-2 sm:w-40">
                        <ProgressBar
                          value={dir.completedCount}
                          max={dir.lessonCount}
                          label={format(t.learn.progress, {
                            done: dir.completedCount,
                            total: dir.lessonCount,
                          })}
                        />
                        <span className="w-10 shrink-0 text-right text-xs text-subtle tabular-nums">
                          {dir.completedCount}/{dir.lessonCount}
                        </span>
                      </span>
                    ) : (
                      <span className="w-28 shrink-0 text-right text-xs text-subtle sm:w-40">
                        {t.learn.inPreparation}
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title={t.welcome.roadmapEmpty} />
          )}
          <LinkButton href="/learn" variant="ghost" size="sm" className="mt-3">
            {d.openLearn}
          </LinkButton>
        </Card>

        <div className="space-y-4">
          <Card title={d.recent}>
            {data.recent.length ? (
              <ul className="-mx-2">
                {data.recent.map((lesson) => (
                  <li key={lesson.slug}>
                    <LessonRow lesson={lesson} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="flex items-center gap-2 text-sm text-muted">
                <History className="size-4 text-subtle" aria-hidden />
                {d.noRecent}
              </p>
            )}
          </Card>
          <Card title={d.exams}>
            {data.exams.length ? (
              <ul className="space-y-2 text-sm">
                {data.exams.map((exam, i) => (
                  <li key={i} className="flex items-center justify-between gap-3">
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{exam.title}</span>
                      <span className="text-xs text-subtle">
                        {dateFormat.format(new Date(exam.submittedAt))}
                      </span>
                    </span>
                    <Badge tone={exam.passed ? "success" : "warning"}>
                      {Math.round(exam.score)}% {exam.passed ? d.passed : d.notPassed}
                    </Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">{d.noExams}</p>
            )}
          </Card>
        </div>
      </div>
    </main>
  );
}
