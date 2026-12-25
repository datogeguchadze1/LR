import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Circle } from "lucide-react";
import { LinkButton } from "@/components/ui/button";
import { Badge, ProgressBar } from "@/components/ui/feedback";
import { ProjectCard } from "@/features/guided/project-card";
import { getGuidedProjects } from "@/features/guided/queries";
import { CourseNav } from "@/features/learn/course-nav";
import { getDirectionTree, getDirections } from "@/features/learn/queries";
import { getReader } from "@/lib/auth/guards";
import { format } from "@/lib/i18n/format";
import { getDictionary, getLocale } from "@/lib/i18n/server";

export async function generateMetadata({ params }: PageProps<"/learn/[direction]">): Promise<Metadata> {
  const [{ direction }, user, locale] = await Promise.all([params, getReader(), getLocale()]);
  const tree = await getDirectionTree(direction, locale, user?.id ?? null);
  return { title: tree?.title ?? "Learn" };
}

export default async function DirectionPage({ params }: PageProps<"/learn/[direction]">) {
  const [{ direction: slug }, user, locale] = await Promise.all([params, getReader(), getLocale()]);
  const [t, tree, directions, allProjects] = await Promise.all([
    getDictionary(locale),
    getDirectionTree(slug, locale, user?.id ?? null),
    getDirections(locale, user?.id ?? null),
    user ? getGuidedProjects(locale, user.id) : [],
  ]);
  const projects = allProjects.filter((p) => p.directionSlug === slug);
  if (!tree) notFound();

  const summary = directions.find((d) => d.slug === slug);
  const done = tree.order.filter((l) => l.completed).length;
  const nextLesson = tree.order.find((l) => !l.completed) ?? tree.order[0];

  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      <CourseNav tree={tree} guest={!user} />
      <main id="main" className="min-w-0 flex-1 px-4 py-10 sm:px-8">
        <div className="mx-auto max-w-3xl">
          <Badge>{tree.kind === "core" ? t.learn.core : t.learn.specializations}</Badge>
          <h1 className="mt-3 text-3xl font-semibold tracking-[-0.02em]">{tree.title}</h1>
          <p className="mt-3 text-lg text-muted">{tree.summary}</p>

          {summary?.prerequisites.length ? (
            <p className="mt-4 text-sm text-subtle">
              {t.learn.recommendedAfter}:{" "}
              {summary.prerequisites.map((p, i) => (
                <span key={p.slug}>
                  {i > 0 ? ", " : null}
                  <Link href={`/learn/${p.slug}`} className="text-accent hover:underline">
                    {p.title}
                  </Link>
                </span>
              ))}
              . {t.learn.prerequisitesNote}
            </p>
          ) : null}

          {user ? (
            <div className="mt-6 max-w-sm">
              <ProgressBar
                value={done}
                max={tree.order.length || 1}
                label={format(t.learn.progress, { done, total: tree.order.length })}
              />
              <p className="mt-1.5 text-xs text-subtle">
                {format(t.learn.progress, { done, total: tree.order.length })}
              </p>
            </div>
          ) : (
            <p className="mt-6 text-xs text-subtle">
              {format(t.learn.lessonsCount, { count: tree.order.length })}
            </p>
          )}

          {nextLesson ? (
            <LinkButton href={`/learn/${tree.slug}/${nextLesson.slug}`} className="mt-6" size="lg">
              {done === 0 ? t.learn.start : done === tree.order.length ? t.learn.review : t.learn.continue}
            </LinkButton>
          ) : (
            <p className="mt-6 text-sm text-subtle">{t.learn.inPreparation}</p>
          )}

          <div className="mt-12 space-y-10">
            {tree.modules.map((mod, mi) => (
              <section key={mod.id} aria-labelledby={`module-${mod.id}`}>
                <h2 id={`module-${mod.id}`} className="text-xl font-semibold">
                  <span className="mr-2 font-mono text-base text-subtle">{mi + 1}.</span>
                  {mod.title}
                </h2>
                {mod.summary ? <p className="mt-1 text-sm text-muted">{mod.summary}</p> : null}
                {mod.topics.map((topic) => (
                  <div key={topic.id} className="mt-5">
                    <h3 className="text-sm font-semibold text-subtle">{topic.title}</h3>
                    <ul className="mt-2 divide-y divide-border rounded-lg border border-border">
                      {topic.lessons.map((lesson) => (
                        <li key={lesson.id}>
                          <Link
                            href={`/learn/${tree.slug}/${lesson.slug}`}
                            className="flex items-center gap-3 px-4 py-3 hover:bg-surface"
                          >
                            {lesson.completed ? (
                              <CheckCircle2
                                className="size-4 shrink-0 text-success"
                                aria-label={t.learn.lessonCompleted}
                              />
                            ) : (
                              <Circle className="size-4 shrink-0 text-border-strong" aria-hidden />
                            )}
                            <span className="flex-1 font-medium">{lesson.title}</span>
                            <span className="hidden text-xs text-subtle sm:inline">
                              {t.learn.difficulty[lesson.difficulty as keyof typeof t.learn.difficulty]}
                            </span>
                            <span className="text-xs text-subtle tabular-nums">
                              {format(t.learn.minutes, { count: lesson.minutes })}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </section>
            ))}
          </div>

          {projects.length ? (
            <section aria-labelledby="projects-title" className="mt-12">
              <h2 id="projects-title" className="text-xl font-semibold">
                {t.guided.openWhole}
              </h2>
              <ul className="mt-4 grid gap-4 sm:grid-cols-2">
                {projects.map((p) => (
                  <ProjectCard key={p.slug} project={p} t={t} />
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      </main>
    </div>
  );
}
