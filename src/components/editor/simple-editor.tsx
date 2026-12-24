"use client";

import { clsx } from "clsx";
import { useId, useLayoutEffect, useRef, type KeyboardEvent } from "react";
import { useI18n } from "@/lib/i18n/client";
import { useHydrated } from "@/lib/use-hydrated";

type EditorLanguage = "python" | "csharp" | "sql";

/** The language of the editor for the runtime of an exercise. Everything else is edited like JavaScript. */
export const editorLanguage = (runtime: string): EditorLanguage | undefined =>
  runtime === "python" || runtime === "csharp" || runtime === "sql" ? runtime : undefined;

/**
 * Lightweight code editor: a monospace textarea with line numbers, Tab
 * indentation and Ctrl/Cmd+Enter to run. Used on small screens and as the
 * fallback when the full Monaco editor is not available.
 */
export function SimpleEditor({
  value,
  onChange,
  onRun,
  label,
  language,
  minRows = 8,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  onRun?: () => void;
  label: string;
  /** Python and C# are indented by four spaces, Python also after a colon. */
  language?: EditorLanguage;
  minRows?: number;
  className?: string;
}) {
  const { t } = useI18n();
  const unit = language === "python" || language === "csharp" ? "    " : "  ";
  const hydrated = useHydrated();
  const ref = useRef<HTMLTextAreaElement>(null);
  // After Escape, the next Tab leaves the editor (keyboard users are never trapped).
  const tabEscapes = useRef(false);
  const helpId = useId();
  // Where the caret belongs after an edit made here. It is set in the same render
  // as the new text, so that keys typed quickly afterwards land in the right place.
  const caret = useRef<[number, number] | null>(null);
  useLayoutEffect(() => {
    if (caret.current) ref.current?.setSelectionRange(...caret.current);
    caret.current = null;
  }, [value]);
  const lines = Math.max(value.split("\n").length, minRows);

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget;
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      onRun?.();
      return;
    }
    if (e.key === "Escape") {
      tabEscapes.current = true;
      return;
    }
    if (e.key === "Tab" && !e.altKey && !e.ctrlKey && !e.metaKey) {
      if (tabEscapes.current) {
        tabEscapes.current = false;
        return;
      }
      e.preventDefault();
      const { selectionStart: start, selectionEnd: end } = el;
      const before = value.slice(0, start);
      const lineStart = before.lastIndexOf("\n") + 1;
      if (e.shiftKey) {
        const line = value.slice(lineStart);
        const remove = Math.min(unit.length, /^ */.exec(line)?.[0].length ?? 0);
        if (!remove) return;
        caret.current = [Math.max(start - remove, lineStart), Math.max(end - remove, lineStart)];
        onChange(value.slice(0, lineStart) + value.slice(lineStart + remove));
      } else {
        caret.current = [start + unit.length, start + unit.length];
        onChange(`${before}${unit}${value.slice(end)}`);
      }
    }
    tabEscapes.current = false;
    if (e.key === "Enter" && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
      // Keep the current indentation on a new line.
      const start = el.selectionStart;
      const lineStart = value.lastIndexOf("\n", start - 1) + 1;
      const indent = /^\s*/.exec(value.slice(lineStart, start))?.[0] ?? "";
      const opens = language === "python" ? /[{[(:]\s*$/ : /[{[(]\s*$/;
      const extra = opens.test(value.slice(lineStart, start)) ? unit : "";
      if (indent || extra) {
        e.preventDefault();
        const insert = `\n${indent}${extra}`;
        caret.current = [start + insert.length, start + insert.length];
        onChange(value.slice(0, start) + insert + value.slice(el.selectionEnd));
      }
    }
  };

  return (
    <div
      className={clsx(
        "flex overflow-hidden rounded-md border border-code-border bg-code font-mono text-[0.8125rem] leading-6",
        className,
      )}
    >
      <div
        aria-hidden
        className="shrink-0 border-r border-code-border px-2 py-2 text-right text-subtle select-none"
      >
        {Array.from({ length: lines }, (_, i) => (
          <div key={i}>{i + 1}</div>
        ))}
      </div>
      <textarea
        ref={ref}
        value={value}
        readOnly={!hydrated}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        aria-label={label}
        aria-describedby={helpId}
        onBlur={() => (tabEscapes.current = false)}
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        wrap="off"
        rows={lines}
        className="min-w-0 flex-1 resize-none bg-transparent px-3 py-2 text-fg outline-none"
      />
      <span id={helpId} className="sr-only">
        {t.code.editorHelp}
      </span>
    </div>
  );
}
