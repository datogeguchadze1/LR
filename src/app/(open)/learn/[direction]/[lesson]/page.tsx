import { ArrowLeft, ArrowRight, BookMarked, CheckCircle2, Clock, ExternalLink, Target } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Alert, Badge } from "@/components/ui/feedback";
import { BlockRenderer } from "@/features/content/block-renderer";
import { documentHeadings } from "@/features/content/blocks";
import { CourseNav } from "@/features/learn/course-nav";
import { Exercise } from "@/features/learn/exercise";
import { KnowledgeCheck } from "@/features/learn/knowledge-check";
import { LessonBookmarkButton, LessonNotesPanel, UrlBookmarkButton } from "@/features/notes/components";
import { CompletionPanel, VisitTracker } from "@/features/learn/lesson-progress";
import { getDirectionTree, getKnowledgeCheck, getLesson, getLessonExercises } from "@/features/learn/queries";
import { TableOfContents } from "@/features/learn/toc";
import { getReader } from "@/lib/auth/guards";
import { format } from "@/lib/i18n/format";
import { getDictionary, getLocale } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";

type Params = PageProps<"/learn/[direction]/[lesson]">;

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const [{ lesson }, user, locale] = await Promise.all([params, getReader(), getLocale()]);
  const data = await getLesson(lesson, locale, user?.id ?? null);
  return { title: data?.title ?? "Lesson" };
}

export default async function LessonPage({ params }: Params) {
  const [{ direction: directionSlug, lesson: lessonSlug }, user, locale] = await Promise.all([
    params,
    getReader(),
    getLocale(),
  ]);
  const [t, tree, lesson] = await Promise.all([
    getDictionary(locale),
    getDirectionTree(directionSlug, locale, user?.id ?? null),
    getLesson(lessonSlug, locale, user?.id ?? null),
  ]);
  if (!tree || !lesson || !tree.order.some((l) => l.slug === lessonSlug)) notFound();

  const supabase = await createClient();
  const [exercises, questions, { data: settings }, { data: bookmarks }, { data: lessonNotes }] =
    await Promise.all([
      getLessonExercises(lesson.id, locale, user?.id ?? null),
      lesson.hasKnowledgeCheck ? getKnowledgeCheck(lesson.id, locale) : Promise.resolve([]),
      user
        ? supabase.from("user_settings").select("learning_prefs").eq("user_id", user.id).single()
        : { data: null },
      user ? supabase.from("bookmarks").select("lesson_id, url") : { data: null },
      user
        ? supabase
            .from("notes")
            .select("id, title")
            .eq("lesson_id", lesson.id)
            .order("updated_at", { ascending: false })
            .limit(10)
        : { data: null },
    ]);
  const lessonBookmarked = (bookmarks ?? []).some((b) => b.lesson_id === lesson.id);
  const bookmarkedUrls = new Set((bookmarks ?? []).flatMap((b) => (b.url ? [b.url] : [])));
  const notesPanel = user ? <LessonNotesPanel lessonId={lesson.id} notes={lessonNotes ?? []} /> : null;
  const defaultLayer =
    (settings?.learning_prefs as { defaultLayer?: string } | null)?.defaultLayer === "deep"
      ? "deep"
      : "beginner";

  // Exercise prompts are documents too; render them on the server with the same renderer.
  const prompts = new Map(
    await Promise.all(
      exercises.map(async (e) => [e.slug, <BlockRenderer key={e.slug} doc={e.prompt} />] as const),
    ),
  );

  const index = tree.order.findIndex((l) => l.slug === lessonSlug);
  const previous = tree.order[index - 1];
  const next = tree.order[index + 1];
  const headings = documentHeadings(lesson.body);
  const updated = new Intl.DateTimeFormat(locale === "ka" ? "ka-GE" : "en-GB", { dateStyle: "long" }).format(
    new Date(lesson.updatedAt),
  );
  const v = lesson.versionInfo;
  const hasVersionInfo = Boolean(v.ecmascript || v.node || v.browsers || v.deprecated?.length || v.notes);

  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      {user ? <VisitTracker lessonId={lesson.id} /> : null}
      <CourseNav tree={tree} currentSlug={lessonSlug} guest={!user} />

      <main id="main" className="min-w-0 flex-1 px-4 py-8 sm:px-8 lg:py-10" lang={lesson.locale}>
        <article className="mx-auto max-w-[46rem]">
          <nav aria-label={t.learn.breadcrumb} className="text-sm text-subtle">
            <Link href="/learn" className="hover:text-fg">
              {t.learn.title}
            </Link>
            <span className="mx-1.5">/</span>
            <Link href={`/learn/${tree.slug}`} className="hover:text-fg">
              {tree.title}
            </Link>
          </nav>

          <header className="mt-4 border-b border-border pb-6">
            <h1 className="text-[2rem] leading-tight font-semibold tracking-[-0.02em]">{lesson.title}</h1>
            <p className="mt-3 text-lg text-muted">{lesson.summary}</p>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-subtle">
              <Badge>{t.learn.difficulty[lesson.difficulty as keyof typeof t.learn.difficulty]}</Badge>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="size-4" aria-hidden />
                {format(t.learn.minutes, { count: lesson.minutes })}
              </span>
              <span>{format(t.learn.updated, { date: updated })}</span>
              <span>{format(t.learn.contentVersion, { version: lesson.contentVersion })}</span>
              {user ? (
                <LessonBookmarkButton
                  lessonId={lesson.id}
                  title={lesson.title}
                  bookmarked={lessonBookmarked}
                />
              ) : null}
              {lesson.progress.completedAt ? (
                <span className="inline-flex items-center gap-1.5 text-success">
                  <CheckCircle2 className="size-4" aria-hidden />
                  {t.learn.lessonCompleted}
                </span>
              ) : null}
            </div>
          </header>

          {lesson.fallback ? (
            <Alert tone="info" className="mt-6">
              {t.learn.fallbackNotice}
            </Alert>
          ) : null}

          <section
            aria-labelledby="objectives-title"
            className="mt-6 rounded-lg border border-border bg-surface px-5 py-4"
          >
            <h2 id="objectives-title" className="flex items-center gap-2 text-sm font-semibold">
              <Target className="size-4 text-accent" aria-hidden />
              {t.learn.objectives}
            </h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-[0.9375rem]">
              {lesson.objectives.map((o, i) => (
                <li key={i}>{o}</li>
              ))}
            </ul>
          </section>

          {lesson.prerequisites.length ? (
            <section aria-labelledby="prereq-title" className="mt-4 text-sm">
              <h2 id="prereq-title" className="font-semibold">
                {t.learn.prerequisites}
              </h2>
              <ul className="mt-1.5 space-y-1">
                {lesson.prerequisites.map((p) => (
                  <li key={p.slug} className="flex items-center gap-2">
                    {p.completed ? (
                      <CheckCircle2 className="size-4 text-success" aria-label={t.learn.lessonCompleted} />
                    ) : (
                      <BookMarked className="size-4 text-subtle" aria-hidden />
                    )}
                    <Link
                      href={`/learn/${p.directionSlug}/${p.slug}`}
                      className="text-accent hover:underline"
                    >
                      {p.title}
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="mt-1 text-xs text-subtle">{t.learn.prerequisitesNote}</p>
            </section>
          ) : null}

          <div className="lesson-body mt-2 text-[1.0625rem] leading-[1.75] text-fg/90">
            <BlockRenderer
              doc={lesson.body}
              slots={{
                defaultLayer,
                exercise: (slug) => {
                  const exercise = exercises.find((e) => e.slug === slug);
                  return exercise ? (
                    <Exercise exercise={exercise} prompt={prompts.get(slug)} guest={!user} />
                  ) : null;
                },
                knowledgeCheck: questions.length ? (
                  <KnowledgeCheck
                    lessonId={lesson.id}
                    questions={questions}
                    guest={!user}
                    passedBefore={Boolean(lesson.progress.knowledgeCheckPassedAt)}
                  />
                ) : null,
              }}
            />
          </div>

          {hasVersionInfo ? (
            <section
              aria-labelledby="compat-title"
              className="mt-10 rounded-lg border border-border px-5 py-4 text-sm wrap-break-word"
            >
              <h2 id="compat-title" className="font-semibold">
                {t.learn.compatibility}
              </h2>
              <dl className="mt-2 grid gap-x-4 gap-y-1.5 sm:grid-cols-[10rem_1fr]">
                {v.ecmascript ? (
                  <>
                    <dt className="text-subtle">{t.learn.ecmascript}</dt>
                    <dd>{v.ecmascript}</dd>
                  </>
                ) : null}
                {v.node ? (
                  <>
                    <dt className="text-subtle">{t.learn.node}</dt>
                    <dd>{v.node}</dd>
                  </>
                ) : null}
                {v.browsers ? (
                  <>
                    <dt className="text-subtle">{t.learn.browsers}</dt>
                    <dd>{v.browsers}</dd>
                  </>
                ) : null}
                {v.deprecated?.length ? (
                  <>
                    <dt className="text-subtle">{t.learn.deprecated}</dt>
                    <dd>
                      <ul className="list-disc pl-4">
                        {v.deprecated.map((d) => (
                          <li key={d}>{d}</li>
                        ))}
                      </ul>
                    </dd>
                  </>
                ) : null}
              </dl>
              {v.notes ? <p className="mt-3 text-muted">{v.notes}</p> : null}
            </section>
          ) : null}

          <section aria-labelledby="refs-inline-title" className="mt-10 xl:hidden">
            <h2 id="refs-inline-title" className="text-sm font-semibold">
              {t.learn.references}
            </h2>
            <ul className="mt-2 space-y-1.5 text-sm">
              {lesson.references.map((r) => (
                <li key={r.url}>
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="text-accent hover:underline"
                  >
                    {r.title}
                  </a>
                  <span className="text-subtle"> ({r.source})</span>
                </li>
              ))}
            </ul>
          </section>

          {notesPanel ? <div className="mt-8 xl:hidden">{notesPanel}</div> : null}

          {user ? (
            <CompletionPanel
              lessonId={lesson.id}
              rule={lesson.completionRule}
              progress={lesson.progress}
              hasKnowledgeCheck={lesson.hasKnowledgeCheck}
            />
          ) : null}

          <nav
            aria-label={t.learn.courseNavigation}
            className="mt-10 grid gap-3 border-t border-border pt-6 sm:grid-cols-2"
          >
            {previous ? (
              <Link
                href={`/learn/${tree.slug}/${previous.slug}`}
                className="group rounded-lg border border-border px-4 py-3 hover:border-border-strong hover:bg-surface"
              >
                <span className="flex items-center gap-1.5 text-xs text-subtle">
                  <ArrowLeft className="size-3.5" aria-hidden />
                  {t.learn.previousLesson}
                </span>
                <span className="mt-1 block font-medium group-hover:text-accent">{previous.title}</span>
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link
                href={`/learn/${tree.slug}/${next.slug}`}
                className="group rounded-lg border border-border px-4 py-3 text-right hover:border-border-strong hover:bg-surface"
              >
                <span className="flex items-center justify-end gap-1.5 text-xs text-subtle">
                  {t.learn.nextLesson}
                  <ArrowRight className="size-3.5" aria-hidden />
                </span>
                <span className="mt-1 block font-medium group-hover:text-accent">{next.title}</span>
              </Link>
            ) : null}
          </nav>
        </article>
      </main>

      <aside className="sticky top-14 hidden h-[calc(100dvh-3.5rem)] w-64 shrink-0 scrollbar-thin space-y-8 overflow-y-auto px-5 py-10 xl:block">
        <TableOfContents headings={headings} />
        {notesPanel}
        <section aria-labelledby="refs-title">
          <p id="refs-title" className="mb-2 text-xs font-semibold tracking-wide text-subtle uppercase">
            {t.learn.references}
          </p>
          <ul className="space-y-2 text-sm">
            {lesson.references.map((r) => (
              <li key={r.url} className="flex items-start gap-1">
                <a
                  href={r.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="group flex min-w-0 flex-1 gap-1.5 text-muted hover:text-fg"
                >
                  <ExternalLink className="mt-1 size-3 shrink-0" aria-hidden />
                  <span>
                    {r.title}
                    <span className="block text-xs text-subtle">{r.source}</span>
                  </span>
                </a>
                {user ? (
                  <UrlBookmarkButton url={r.url} title={r.title} bookmarked={bookmarkedUrls.has(r.url)} />
                ) : null}
              </li>
            ))}
          </ul>
        </section>
        {lesson.related.length ? (
          <section aria-labelledby="related-title">
            <p id="related-title" className="mb-2 text-xs font-semibold tracking-wide text-subtle uppercase">
              {t.learn.related}
            </p>
            <ul className="space-y-1.5 text-sm">
              {lesson.related.map((r) => (
                <li key={r.slug}>
                  <Link href={`/learn/${r.directionSlug}/${r.slug}`} className="text-muted hover:text-fg">
                    {r.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </aside>
    </div>
  );
}
