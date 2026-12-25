import { BookOpenText, FlaskConical, GitBranch, ListChecks, NotebookPen, TerminalSquare } from "lucide-react";
import Link from "next/link";
import { PublicHeader } from "@/components/layout/public-header";
import { LocaleSwitcher } from "@/components/preferences/locale-switcher";
import { LinkButton } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth/guards";
import { format } from "@/lib/i18n/format";
import { getDictionary, getLocale } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";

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
  const locale = await getLocale();
  const [t, user, supabase] = await Promise.all([getDictionary(locale), getCurrentUser(), createClient()]);
  const w = t.welcome;
  const { data: roadmap } = await supabase.rpc("public_roadmap", { p_locale: locale });
  const core = (roadmap ?? []).filter((d) => d.kind === "core");
  const specializations = (roadmap ?? []).filter((d) => d.kind === "specialization");

  return (
    <>
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-accent px-3 py-2 text-accent-fg focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        {t.a11y.skipToContent}
      </a>
      <PublicHeader t={t} signedIn={Boolean(user)} />
      <main id="main" className="flex-1">
        <section className="border-b border-border">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
            <p className="text-sm font-medium text-accent">{w.eyebrow}</p>
            <h1 className="mt-4 max-w-3xl text-[2rem] leading-tight font-semibold tracking-[-0.02em] text-balance sm:text-5xl sm:leading-[1.1]">
              {w.title}
            </h1>
            <p className="mt-5 max-w-2xl text-lg text-muted">{w.lead}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <LinkButton href="/learn" size="lg">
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
            {core.length + specializations.length === 0 ? (
              <p className="mt-8 text-sm text-subtle">{w.roadmapEmpty}</p>
            ) : (
              <div className="mt-10 grid gap-10 lg:grid-cols-[2fr_1fr]">
                <RoadmapGroup
                  title={w.coreLabel}
                  items={core}
                  countLabel={(n) => format(w.modulesCount, { count: n })}
                  numbered
                />
                <RoadmapGroup
                  title={w.specializationsLabel}
                  items={specializations}
                  countLabel={(n) => format(w.modulesCount, { count: n })}
                />
              </div>
            )}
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
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-sm text-subtle sm:px-6">
          <span>{w.footer}</span>
          <LocaleSwitcher />
        </div>
      </footer>
    </>
  );
}

type RoadmapItem = { id: string; slug: string; title: string; summary: string; module_count: number };

function RoadmapGroup({
  title,
  items,
  countLabel,
  numbered,
}: {
  title: string;
  items: RoadmapItem[];
  countLabel: (n: number) => string;
  numbered?: boolean;
}) {
  if (items.length === 0) return null;
  return (
    <div>
      <h3 className="text-sm font-semibold tracking-wide text-subtle uppercase">{title}</h3>
      <ol className="mt-4 divide-y divide-border border-y border-border">
        {items.map((item, index) => (
          <li key={item.id} className="flex gap-4 py-4">
            {numbered ? (
              <span className="w-6 shrink-0 pt-0.5 text-right font-mono text-sm text-subtle tabular-nums">
                {String(index + 1).padStart(2, "0")}
              </span>
            ) : null}
            <div className="min-w-0">
              <p className="font-medium">
                <Link href={`/learn/${item.slug}`} className="hover:text-accent hover:underline">
                  {item.title}
                </Link>
              </p>
              {item.summary ? <p className="mt-1 text-sm text-muted">{item.summary}</p> : null}
              <p className="mt-1.5 text-xs text-subtle">{countLabel(item.module_count)}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
