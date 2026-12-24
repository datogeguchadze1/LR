import { CheckCircle2, Clock, Target } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/feedback";
import { BlockRenderer } from "@/features/content/block-renderer";
import { GuidedProject } from "@/features/guided/guided-project";
import { runtimeNames } from "@/features/guided/project-card";
import { getGuidedProject } from "@/features/guided/queries";
import { requireUserPage } from "@/lib/auth/guards";
import { format } from "@/lib/i18n/format";
import { getDictionary, getLocale } from "@/lib/i18n/server";

type Params = PageProps<"/learn/projects/[project]">;

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const [{ project }, user, locale] = await Promise.all([params, requireUserPage(), getLocale()]);
  const data = await getGuidedProject(project, locale, user.id);
  return { title: data?.title ?? "Guided project" };
}

export default async function GuidedProjectPage({ params }: Params) {
  const [{ project: slug }, user, locale] = await Promise.all([params, requireUserPage(), getLocale()]);
  const [t, project] = await Promise.all([getDictionary(locale), getGuidedProject(slug, locale, user.id)]);
  if (!project || project.steps.length === 0) notFound();

  return (
    <main id="main" className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
      <nav aria-label={t.learn.breadcrumb} className="text-sm text-subtle">
        <Link href="/learn" className="hover:text-fg">
          {t.learn.title}
        </Link>
        <span className="mx-1.5">/</span>
        <Link href="/learn/projects" className="hover:text-fg">
          {t.guided.title}
        </Link>
      </nav>
      <header className="mt-4 max-w-3xl">
        <h1 className="text-[2rem] leading-tight font-semibold tracking-[-0.02em]">{project.title}</h1>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-subtle">
          <Badge>{runtimeNames[project.runtime] ?? project.runtime}</Badge>
          <Badge>{t.learn.difficulty[project.difficulty as keyof typeof t.learn.difficulty]}</Badge>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="size-4" aria-hidden />
            {format(t.learn.minutes, { count: project.minutes })}
          </span>
          {project.direction ? (
            <Link href={`/learn/${project.direction.slug}`} className="text-accent hover:underline">
              {project.direction.title}
            </Link>
          ) : null}
          {project.progress?.passed ? (
            <span className="inline-flex items-center gap-1.5 text-success">
              <CheckCircle2 className="size-4" aria-hidden />
              {t.guided.finished}
            </span>
          ) : null}
        </div>
        <div className="mt-2 text-[1.0625rem] leading-[1.75] text-fg/90">
          <BlockRenderer doc={project.brief} />
        </div>
        {project.requirements.length ? (
          <section
            aria-labelledby="requirements-title"
            className="rounded-lg border border-border bg-surface px-5 py-4"
          >
            <h2 id="requirements-title" className="flex items-center gap-2 text-sm font-semibold">
              <Target className="size-4 text-accent" aria-hidden />
              {t.guided.requirements}
            </h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-[0.9375rem]">
              {project.requirements.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </section>
        ) : null}
      </header>
      <GuidedProject
        id={project.id}
        runtime={project.runtime}
        starter={project.starter}
        progress={project.progress}
        steps={project.steps.map((step, i) => ({
          title: step.title,
          hints: step.hints,
          tests: step.tests,
          body: <BlockRenderer key={i} doc={step.body} />,
        }))}
      />
    </main>
  );
}
