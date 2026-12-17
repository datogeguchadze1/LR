import type { Metadata } from "next";
import Link from "next/link";
import { ProgressBar } from "@/components/ui/feedback";
import { getDirections, type DirectionSummary } from "@/features/learn/queries";
import { requireUserPage } from "@/lib/auth/guards";
import { format } from "@/lib/i18n/format";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import { getDictionary, getLocale } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Learn" };

function DirectionCard({
  direction,
  index,
  t,
}: {
  direction: DirectionSummary;
  index?: number;
  t: Dictionary;
}) {
  const empty = direction.lessonCount === 0;
  return (
    <li>
      <Link
        href={`/learn/${direction.slug}`}
        className="group flex h-full flex-col rounded-lg border border-border bg-bg p-5 transition-colors hover:border-border-strong hover:bg-surface"
      >
        <div className="flex items-baseline gap-3">
          {index !== undefined ? (
            <span className="font-mono text-sm text-subtle tabular-nums">
              {String(index + 1).padStart(2, "0")}
            </span>
          ) : null}
          <h3 className="font-semibold group-hover:text-accent">{direction.title}</h3>
        </div>
        <p className="mt-2 flex-1 text-sm text-muted">{direction.summary}</p>
        {direction.prerequisites.length ? (
          <p className="mt-3 text-xs text-subtle">
            {t.learn.recommendedAfter}: {direction.prerequisites.map((p) => p.title).join(", ")}
          </p>
        ) : null}
        <div className="mt-4">
          {empty ? (
            <p className="text-xs font-medium text-subtle">{t.learn.inPreparation}</p>
          ) : (
            <>
              <ProgressBar
                value={direction.completedCount}
                max={direction.lessonCount}
                label={format(t.learn.progress, {
                  done: direction.completedCount,
                  total: direction.lessonCount,
                })}
              />
              <p className="mt-1.5 text-xs text-subtle">
                {format(t.learn.progress, { done: direction.completedCount, total: direction.lessonCount })}
              </p>
            </>
          )}
        </div>
      </Link>
    </li>
  );
}

export default async function LearnPage() {
  const [user, locale] = await Promise.all([requireUserPage(), getLocale()]);
  const [t, directions] = await Promise.all([getDictionary(locale), getDirections(locale, user.id)]);
  const core = directions.filter((d) => d.kind === "core");
  const specializations = directions.filter((d) => d.kind === "specialization");

  return (
    <main id="main" className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-[-0.01em]">{t.learn.title}</h1>
      <p className="mt-2 max-w-3xl text-muted">{t.learn.lead}</p>

      <section aria-labelledby="core-title" className="mt-10">
        <h2 id="core-title" className="text-sm font-semibold tracking-wide text-subtle uppercase">
          {t.learn.core}
        </h2>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {core.map((d) => (
            <DirectionCard key={d.id} direction={d} index={d.position - 1} t={t} />
          ))}
        </ul>
      </section>

      {specializations.length ? (
        <section aria-labelledby="spec-title" className="mt-12">
          <h2 id="spec-title" className="text-sm font-semibold tracking-wide text-subtle uppercase">
            {t.learn.specializations}
          </h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {specializations.map((d) => (
              <DirectionCard key={d.id} direction={d} t={t} />
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
