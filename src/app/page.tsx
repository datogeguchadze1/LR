import { BookOpenText, FlaskConical, GitBranch, ListChecks, NotebookPen, TerminalSquare } from "lucide-react";
import { PublicHeader } from "@/components/layout/public-header";
import { LinkButton } from "@/components/ui/button";
import { getDictionary } from "@/lib/i18n/server";

const featureIcons = {
  lessons: BookOpenText,
  practice: FlaskConical,
  playground: TerminalSquare,
  visualizations: GitBranch,
  exams: ListChecks,
  notes: NotebookPen,
} as const;

const technologies = ["JavaScript", "HTML and CSS", "Node.js", "TypeScript", "React", "Next.js"];

export default async function WelcomePage() {
  const t = await getDictionary();
  const w = t.welcome;

  return (
    <>
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-accent px-3 py-2 text-accent-fg focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        {t.a11y.skipToContent}
      </a>
      <PublicHeader t={t} />
      <main id="main" className="flex-1">
        <section className="border-b border-border">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
            <p className="text-sm font-medium text-accent">{w.eyebrow}</p>
            <h1 className="mt-4 max-w-3xl text-[2rem] leading-tight font-semibold tracking-[-0.02em] text-balance sm:text-5xl sm:leading-[1.1]">
              {w.title}
            </h1>
            <p className="mt-5 max-w-2xl text-lg text-muted">{w.lead}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <LinkButton href="/login" size="lg">
                {w.primaryCta}
              </LinkButton>
              <LinkButton href="#roadmap" variant="secondary" size="lg">
                {w.secondaryCta}
              </LinkButton>
            </div>
            <p className="mt-4 text-sm text-subtle">{w.accessNote}</p>
          </div>
        </section>

        <section aria-labelledby="features-title" className="border-b border-border bg-surface">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <h2 id="features-title" className="text-2xl font-semibold tracking-[-0.01em]">
              {w.featuresTitle}
            </h2>
            <ul className="mt-8 grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
              {(Object.keys(featureIcons) as (keyof typeof featureIcons)[]).map((key) => {
                const Icon = featureIcons[key];
                return (
                  <li key={key} className="bg-bg p-6">
                    <Icon className="size-5 text-accent" aria-hidden />
                    <h3 className="mt-4 font-semibold">{w.features[key].title}</h3>
                    <p className="mt-2 text-sm text-muted">{w.features[key].body}</p>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        <section id="roadmap" aria-labelledby="roadmap-title" className="scroll-mt-14 border-b border-border">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <h2 id="roadmap-title" className="text-2xl font-semibold tracking-[-0.01em]">
              {w.roadmapTitle}
            </h2>
            <p className="mt-3 max-w-2xl text-muted">{w.roadmapLead}</p>
          </div>
        </section>

        <section aria-labelledby="tech-title">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <h2 id="tech-title" className="text-2xl font-semibold tracking-[-0.01em]">
              {w.technologyTitle}
            </h2>
            <p className="mt-3 max-w-2xl text-muted">{w.technologyLead}</p>
            <ul className="mt-6 flex flex-wrap gap-2">
              {technologies.map((name) => (
                <li
                  key={name}
                  className="rounded-md border border-border bg-surface px-3 py-1.5 font-mono text-sm text-fg"
                >
                  {name}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
      <footer className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-8 text-sm text-subtle sm:px-6">{w.footer}</div>
      </footer>
    </>
  );
}
