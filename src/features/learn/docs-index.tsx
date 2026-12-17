"use client";

import { clsx } from "clsx";
import { Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { EmptyState } from "@/components/ui/feedback";
import { useI18n } from "@/lib/i18n/client";

export type DocEntry = {
  slug: string;
  title: string;
  summary: string;
  difficulty: string;
  directionSlug: string;
  directionTitle: string;
  moduleTitle: string;
  topicTitle: string;
};

export function DocsIndex({ entries }: { entries: DocEntry[] }) {
  const { t, locale } = useI18n();
  const d = t.docs;
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"direction" | "alpha">("direction");
  const q = query.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      q
        ? entries.filter((e) =>
            [e.title, e.summary, e.topicTitle, e.moduleTitle].some((v) => v.toLowerCase().includes(q)),
          )
        : entries,
    [entries, q],
  );

  const grouped = useMemo(() => {
    const map = new Map<string, { title: string; modules: Map<string, DocEntry[]> }>();
    for (const e of filtered) {
      const dir = map.get(e.directionSlug) ?? { title: e.directionTitle, modules: new Map() };
      dir.modules.set(e.moduleTitle, [...(dir.modules.get(e.moduleTitle) ?? []), e]);
      map.set(e.directionSlug, dir);
    }
    return [...map.entries()];
  }, [filtered]);

  const alpha = useMemo(() => {
    const collator = new Intl.Collator(locale);
    const sorted = [...filtered].sort((a, b) => collator.compare(a.title, b.title));
    const letters = new Map<string, DocEntry[]>();
    for (const e of sorted) {
      const letter = e.title.charAt(0).toLocaleUpperCase(locale);
      letters.set(letter, [...(letters.get(letter) ?? []), e]);
    }
    return [...letters.entries()];
  }, [filtered, locale]);

  if (!entries.length) return <EmptyState className="mt-8" title={d.empty} />;

  const item = (e: DocEntry) => (
    <li key={e.slug}>
      <Link
        href={`/learn/${e.directionSlug}/${e.slug}`}
        className="block rounded-md px-3 py-2 hover:bg-surface"
      >
        <span className="font-medium">{e.title}</span>
        <span className="ml-2 text-xs text-subtle">{e.topicTitle}</span>
        {e.summary ? <span className="line-clamp-1 block text-sm text-muted">{e.summary}</span> : null}
      </Link>
    </li>
  );

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center gap-3">
        <label className="relative w-full max-w-md">
          <span className="sr-only">{d.filter}</span>
          <Search className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-subtle" aria-hidden />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={d.filter}
            className="h-9 w-full rounded-md border border-border-strong bg-bg pr-3 pl-8 text-sm outline-none focus-visible:border-accent"
          />
        </label>
        <div role="tablist" className="flex rounded-md border border-border p-0.5">
          {(["direction", "alpha"] as const).map((v) => (
            <button
              key={v}
              type="button"
              role="tab"
              aria-selected={view === v}
              onClick={() => setView(v)}
              className={clsx(
                "rounded-[5px] px-2.5 py-1 text-xs font-medium",
                view === v ? "bg-surface-3 text-fg" : "text-muted hover:text-fg",
              )}
            >
              {v === "direction" ? d.byDirection : d.alphabetical}
            </button>
          ))}
        </div>
      </div>
      {filtered.length === 0 ? (
        <p className="mt-8 text-sm text-subtle">{d.noMatch}</p>
      ) : view === "direction" ? (
        <div className="mt-8 space-y-10">
          {grouped.map(([slug, dir]) => (
            <section key={slug} aria-labelledby={`docs-${slug}`}>
              <h2 id={`docs-${slug}`} className="text-lg font-semibold">
                {dir.title}
              </h2>
              {[...dir.modules.entries()].map(([moduleTitle, items]) => (
                <div key={moduleTitle} className="mt-3">
                  <h3 className="text-sm font-semibold text-subtle">{moduleTitle}</h3>
                  <ul className="mt-1">{items.map(item)}</ul>
                </div>
              ))}
            </section>
          ))}
        </div>
      ) : (
        <div className="mt-8 space-y-6">
          {alpha.map(([letter, items]) => (
            <section key={letter} aria-label={letter}>
              <h2 className="font-mono text-lg font-semibold text-accent">{letter}</h2>
              <ul className="mt-1">{items.map(item)}</ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
