import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/ui/feedback";
import { ProjectCard } from "@/features/guided/project-card";
import { getGuidedProjects } from "@/features/guided/queries";
import { requireUserPage } from "@/lib/auth/guards";
import { getDictionary, getLocale } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Guided projects" };

export default async function GuidedProjectsPage() {
  const [user, locale] = await Promise.all([requireUserPage(), getLocale()]);
  const [t, projects] = await Promise.all([getDictionary(locale), getGuidedProjects(locale, user.id)]);
  return (
    <main id="main" className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <nav aria-label={t.learn.breadcrumb} className="text-sm text-subtle">
        <Link href="/learn" className="hover:text-fg">
          {t.learn.title}
        </Link>
      </nav>
      <h1 className="mt-3 text-2xl font-semibold tracking-[-0.01em]">{t.guided.title}</h1>
      <p className="mt-2 max-w-3xl text-muted">{t.guided.lead}</p>
      {projects.length ? (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <ProjectCard key={p.slug} project={p} t={t} />
          ))}
        </ul>
      ) : (
        <EmptyState className="mt-8" title={t.guided.empty} />
      )}
    </main>
  );
}
