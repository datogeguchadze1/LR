"use client";

import { clsx } from "clsx";
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from "lucide-react";
import { useEffect, useId, useState, type ReactNode } from "react";
import { useI18n } from "@/lib/i18n/client";

export type Localized = { en: string; ka: string };

export type Step<S> = { state: S; description: Localized; line?: number };

const labels = {
  en: {
    play: "Play",
    pause: "Pause",
    restart: "Restart",
    previous: "Previous step",
    next: "Next step",
    step: "Step {n} of {total}",
    speed: "Speed",
  },
  ka: {
    play: "დაკვრა",
    pause: "პაუზა",
    restart: "თავიდან",
    previous: "წინა ნაბიჯი",
    next: "შემდეგი ნაბიჯი",
    step: "ნაბიჯი {n} / {total}",
    speed: "სიჩქარე",
  },
};

/**
 * Generic step-through player for teaching visualizations: play, pause, restart,
 * previous/next and a description of every step. Respects reduced motion by not
 * auto-advancing faster than the reader can follow (playback is user-started).
 */
export function StepPlayer<S>({
  title,
  steps,
  code,
  render,
}: {
  title: Localized;
  steps: Step<S>[];
  code?: string;
  render: (state: S, index: number) => ReactNode;
}) {
  const { locale } = useI18n();
  const l = labels[locale];
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [delay, setDelay] = useState(1800);
  const id = useId();
  const step = steps[index];
  const atEnd = index === steps.length - 1;

  // Playback stops by itself at the last step.
  const isPlaying = playing && !atEnd;

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setTimeout(() => setIndex((i) => Math.min(i + 1, steps.length - 1)), delay);
    return () => clearTimeout(timer);
  }, [isPlaying, index, delay, steps.length]);

  const button =
    "inline-flex size-8 items-center justify-center rounded-md border border-border bg-bg text-muted hover:bg-surface-2 hover:text-fg disabled:opacity-40";

  return (
    <figure className="my-8 overflow-hidden rounded-lg border border-border" aria-labelledby={`${id}-title`}>
      <figcaption
        id={`${id}-title`}
        className="border-b border-border bg-surface px-4 py-2.5 text-sm font-semibold"
      >
        {title[locale]}
      </figcaption>
      <div className={clsx("grid gap-0", code && "lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]")}>
        {code ? (
          <pre className="overflow-x-auto border-b border-border bg-code px-0 py-3 font-mono text-[0.78rem] leading-6 lg:border-r lg:border-b-0">
            {code.split("\n").map((line, i) => (
              <div
                key={i}
                className={clsx(
                  "flex px-3 transition-colors duration-300",
                  step.line === i + 1 ? "bg-accent-soft text-fg" : "text-muted",
                )}
              >
                <span className="mr-3 w-5 shrink-0 text-right text-subtle select-none">{i + 1}</span>
                <span className="whitespace-pre">{line || " "}</span>
              </div>
            ))}
          </pre>
        ) : null}
        <div className="min-w-0 p-4">{render(step.state, index)}</div>
      </div>
      <div className="border-t border-border bg-surface px-4 py-3">
        <p aria-live="polite" className="min-h-12 text-sm">
          {step.description[locale]}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={button}
            onClick={() => setIndex(0)}
            aria-label={l.restart}
            title={l.restart}
          >
            <RotateCcw className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            className={button}
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
            disabled={index === 0}
            aria-label={l.previous}
            title={l.previous}
          >
            <ChevronLeft className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            className={clsx(button, "w-auto gap-1.5 px-3 text-sm font-medium text-fg")}
            onClick={() => {
              if (isPlaying) {
                setPlaying(false);
              } else {
                if (atEnd) setIndex(0);
                setPlaying(true);
              }
            }}
          >
            {isPlaying ? <Pause className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
            {isPlaying ? l.pause : l.play}
          </button>
          <button
            type="button"
            className={button}
            onClick={() => setIndex((i) => Math.min(steps.length - 1, i + 1))}
            disabled={atEnd}
            aria-label={l.next}
            title={l.next}
          >
            <ChevronRight className="size-4" aria-hidden />
          </button>
          <span className="ml-1 text-xs text-subtle tabular-nums">
            {l.step.replace("{n}", String(index + 1)).replace("{total}", String(steps.length))}
          </span>
          <label className="ml-auto flex items-center gap-2 text-xs text-subtle">
            {l.speed}
            <select
              value={delay}
              onChange={(e) => setDelay(Number(e.target.value))}
              className="h-7 rounded-md border border-border bg-bg px-1.5 text-xs text-fg"
            >
              <option value={2800}>0.5x</option>
              <option value={1800}>1x</option>
              <option value={900}>2x</option>
            </select>
          </label>
        </div>
      </div>
    </figure>
  );
}

/** A labelled box used by several visualizations. */
export function Panel({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={clsx("rounded-md border border-border", className)}>
      <p className="border-b border-border bg-surface px-2.5 py-1 text-[0.6875rem] font-semibold tracking-wide text-subtle uppercase">
        {label}
      </p>
      <div className="p-2">{children}</div>
    </div>
  );
}
