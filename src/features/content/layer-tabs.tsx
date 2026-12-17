"use client";

import { clsx } from "clsx";
import { GraduationCap, Microscope } from "lucide-react";
import { useEffect, useId, useState, type ReactNode } from "react";
import { useI18n } from "@/lib/i18n/client";

/**
 * Two explanatory layers. Both panels stay in the DOM (the inactive one is
 * hidden), so table-of-contents links to headings in either layer keep working:
 * navigating to a heading inside the hidden layer switches to it.
 */
export function LayerTabs({
  beginner,
  deep,
  deepHeadingIds,
  initial,
}: {
  beginner: ReactNode;
  deep: ReactNode;
  deepHeadingIds: string[];
  initial: "beginner" | "deep";
}) {
  const { t } = useI18n();
  const [active, setActive] = useState<"beginner" | "deep">(initial);
  const id = useId();

  useEffect(() => {
    const sync = () => {
      const hash = decodeURIComponent(window.location.hash.slice(1));
      if (!hash) return;
      if (deepHeadingIds.includes(hash)) setActive("deep");
      else if (document.getElementById(`${id}-beginner`)?.querySelector(`[id="${CSS.escape(hash)}"]`))
        setActive("beginner");
      requestAnimationFrame(() => document.getElementById(hash)?.scrollIntoView());
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [deepHeadingIds, id]);

  const tabs = [
    { key: "beginner" as const, label: t.learn.beginnerLayer, Icon: GraduationCap },
    { key: "deep" as const, label: t.learn.deepLayer, Icon: Microscope },
  ];

  return (
    <section className="my-8 rounded-lg border border-border">
      <div
        role="tablist"
        aria-label={t.learn.explanationDepth}
        className="flex gap-1 border-b border-border bg-surface px-2 pt-2"
        onKeyDown={(e) => {
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            const next = active === "beginner" ? "deep" : "beginner";
            setActive(next);
            document.getElementById(`${id}-tab-${next}`)?.focus();
          }
        }}
      >
        {tabs.map(({ key, label, Icon }) => (
          <button
            key={key}
            id={`${id}-tab-${key}`}
            type="button"
            role="tab"
            aria-selected={active === key}
            aria-controls={`${id}-${key}`}
            tabIndex={active === key ? 0 : -1}
            onClick={() => setActive(key)}
            className={clsx(
              "-mb-px inline-flex items-center gap-2 rounded-t-md border border-b-0 px-3 py-2 text-sm font-medium transition-colors",
              active === key ? "border-border bg-bg text-fg" : "border-transparent text-muted hover:text-fg",
            )}
          >
            <Icon className={clsx("size-4", active === key && "text-accent")} aria-hidden />
            {label}
          </button>
        ))}
      </div>
      {tabs.map(({ key }) => (
        <div
          key={key}
          id={`${id}-${key}`}
          role="tabpanel"
          aria-labelledby={`${id}-tab-${key}`}
          hidden={active !== key}
          className="px-5 py-2 sm:px-6"
        >
          {key === "beginner" ? beginner : deep}
        </div>
      ))}
    </section>
  );
}
