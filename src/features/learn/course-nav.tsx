"use client";

import { clsx } from "clsx";
import { CheckCircle2, ChevronRight, Circle, PanelLeft, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n/client";
import type { DirectionTree } from "./queries";

function Tree({
  tree,
  currentSlug,
  onNavigate,
}: {
  tree: DirectionTree;
  currentSlug?: string;
  onNavigate?: () => void;
}) {
  const { t } = useI18n();
  return (
    <ul className="space-y-1">
      {tree.modules.map((mod) => {
        const containsCurrent = mod.topics.some((tp) => tp.lessons.some((l) => l.slug === currentSlug));
        return (
          <li key={mod.id}>
            <details open={containsCurrent || !currentSlug} className="group">
              <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-semibold text-fg hover:bg-surface-2 [&::-webkit-details-marker]:hidden">
                <ChevronRight
                  className="size-3.5 shrink-0 text-subtle transition-transform group-open:rotate-90"
                  aria-hidden
                />
                {mod.title}
              </summary>
              <div className="mt-1 mb-2 ml-3 border-l border-border pl-2">
                {mod.topics.map((topic) => (
                  <div key={topic.id} className="mb-2">
                    <p className="px-2 py-1 text-xs font-medium text-subtle">{topic.title}</p>
                    <ul>
                      {topic.lessons.map((lesson) => {
                        const current = lesson.slug === currentSlug;
                        return (
                          <li key={lesson.id}>
                            <Link
                              href={`/learn/${tree.slug}/${lesson.slug}`}
                              onClick={onNavigate}
                              aria-current={current ? "page" : undefined}
                              className={clsx(
                                "flex items-start gap-2 rounded-md px-2 py-1.5 text-sm transition-colors",
                                current
                                  ? "bg-accent-soft font-medium text-accent-soft-fg"
                                  : "text-muted hover:bg-surface-2 hover:text-fg",
                              )}
                            >
                              {lesson.completed ? (
                                <CheckCircle2
                                  className="mt-0.5 size-3.5 shrink-0 text-success"
                                  aria-label={t.learn.lessonCompleted}
                                />
                              ) : (
                                <Circle className="mt-0.5 size-3.5 shrink-0 text-border-strong" aria-hidden />
                              )}
                              <span>{lesson.title}</span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            </details>
          </li>
        );
      })}
    </ul>
  );
}

export function CourseNav({
  tree,
  currentSlug,
  guest,
}: {
  tree: DirectionTree;
  currentSlug?: string;
  guest?: boolean;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const done = tree.order.filter((l) => l.completed).length;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const header = (
    <div className="mb-3 px-2">
      <Link href={`/learn/${tree.slug}`} className="text-sm font-semibold text-fg hover:text-accent">
        {tree.title}
      </Link>
      <p className="mt-0.5 text-xs text-subtle">
        {guest
          ? t.learn.lessonsCount.replace("{count}", String(tree.order.length))
          : t.learn.progress.replace("{done}", String(done)).replace("{total}", String(tree.order.length))}
      </p>
    </div>
  );

  return (
    <>
      <nav
        aria-label={t.learn.courseNavigation}
        className="sticky top-14 hidden h-[calc(100dvh-3.5rem)] w-72 shrink-0 scrollbar-thin overflow-y-auto border-r border-border px-3 py-6 lg:block"
      >
        {header}
        <Tree tree={tree} currentSlug={currentSlug} />
      </nav>

      <div className="sticky top-14 z-20 border-b border-border bg-bg/95 px-4 py-2 backdrop-blur lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={open}
          aria-controls="course-drawer"
          className="inline-flex items-center gap-2 rounded-md px-2 py-1 text-sm font-medium text-muted hover:bg-surface-2 hover:text-fg"
        >
          <PanelLeft className="size-4" aria-hidden />
          {t.learn.courseNavigation}
        </button>
      </div>

      {open ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/40"
            aria-label={t.common.close}
            onClick={() => setOpen(false)}
          />
          <nav
            id="course-drawer"
            aria-label={t.learn.courseNavigation}
            className="absolute inset-y-0 left-0 w-[min(20rem,85vw)] overflow-y-auto border-r border-border bg-bg px-3 py-4 shadow-pop"
          >
            <div className="mb-2 flex justify-end">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-md p-1.5 text-subtle hover:bg-surface-2 hover:text-fg"
                aria-label={t.common.close}
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>
            {header}
            <Tree tree={tree} currentSlug={currentSlug} onNavigate={() => setOpen(false)} />
          </nav>
        </div>
      ) : null}
    </>
  );
}
