"use client";

import { clsx } from "clsx";
import { useEffect, useState } from "react";
import type { DocHeading } from "@/features/content/blocks";
import { useI18n } from "@/lib/i18n/client";

/** "On this page" with scroll tracking. Headings in the hidden layer are listed too. */
export function TableOfContents({ headings }: { headings: DocHeading[] }) {
  const { t } = useI18n();
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const elements = headings
      .map((h) => document.getElementById(h.id))
      .filter((el): el is HTMLElement => el !== null);
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting && e.target.getClientRects().length > 0);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-80px 0px -70% 0px" },
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [headings]);

  if (headings.length === 0) return null;

  return (
    <nav aria-label={t.learn.onThisPage}>
      <p className="mb-2 text-xs font-semibold tracking-wide text-subtle uppercase">{t.learn.onThisPage}</p>
      <ul className="space-y-1 border-l border-border text-sm">
        {headings.map((h) => (
          <li key={h.id}>
            <a
              href={`#${h.id}`}
              className={clsx(
                "-ml-px block border-l py-0.5 transition-colors",
                h.level === 3 || h.layer ? "pl-5" : "pl-3",
                active === h.id ? "border-accent text-fg" : "border-transparent text-muted hover:text-fg",
              )}
            >
              {h.text}
              {h.layer === "deep" ? (
                <span className="ml-1.5 text-[0.6875rem] text-subtle">{t.learn.deepShort}</span>
              ) : null}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
