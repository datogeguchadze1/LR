"use client";

import { clsx } from "clsx";
import { Check, Copy, Play, Trash2 } from "lucide-react";
import { useState } from "react";
import { Spinner } from "@/components/ui/spinner";
import { CompilerNotice } from "@/features/runner/compiler-notice";
import { ReactPreview } from "@/features/runner/react-preview";
import { prepareReact, runScript } from "@/features/runner/run";
import type { ConsoleEntry } from "@/features/runner/worker-main";
import { format } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/client";

type Output = { entries: ConsoleEntry[]; error?: string; durationMs?: number };

export function ConsoleOutput({ output, label }: { output: Output; label: string }) {
  const { t } = useI18n();
  return (
    <div role="log" aria-label={label} className="border-t border-code-border bg-surface px-4 py-3">
      <p className="mb-1.5 text-[0.6875rem] font-semibold tracking-wide text-subtle uppercase">{label}</p>
      {output.entries.length === 0 && !output.error ? (
        <p className="font-mono text-xs text-subtle">{t.code.noOutput}</p>
      ) : (
        <pre className="max-h-64 overflow-auto font-mono text-xs leading-relaxed whitespace-pre-wrap">
          {output.entries.map((entry, i) => (
            <div
              key={i}
              className={clsx(
                entry.level === "error" && "text-danger",
                entry.level === "warn" && "text-warning",
                entry.table && "w-max pb-2 whitespace-pre",
              )}
            >
              {entry.text}
            </div>
          ))}
          {output.error ? <div className="text-danger">{output.error}</div> : null}
        </pre>
      )}
    </div>
  );
}

/**
 * Frame for server-highlighted code. `html` comes from Shiki, which escapes the
 * source. Runnable blocks execute `code` in the sandbox.
 */
export function CodeBlock({
  html,
  code,
  filename,
  language,
  runnable,
}: {
  html: string;
  code: string;
  filename?: string;
  language: string;
  runnable?: boolean;
}) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const [running, setRunning] = useState(false);
  const [output, setOutput] = useState<Output | null>(null);
  const [preview, setPreview] = useState<{ body: string; run: number } | null>(null);

  const run = async () => {
    setRunning(true);
    try {
      if (language === "jsx") {
        // The preview reports its output while it runs, also after later clicks.
        const { body, errors } = await prepareReact(code);
        setOutput({ entries: [], error: errors?.join("\n") });
        setPreview(body ? { body, run: (preview?.run ?? 0) + 1 } : null);
        return;
      }
      const result = await runScript(code, language);
      setOutput({
        entries: result.console,
        error:
          [
            ...(result.typeErrors ?? []),
            ...(result.error
              ? [
                  // Compiled TypeScript has other line numbers than the code on the page.
                  result.error.traceback ??
                    `${result.error.name}: ${result.error.message}${result.error.line && language !== "ts" ? ` (${format(t.code.line, { line: result.error.line })})` : ""}`,
                ]
              : []),
          ].join("\n") || undefined,
        durationMs: result.durationMs,
      });
    } catch (error) {
      setOutput({ entries: [], error: error instanceof Error ? error.message : String(error) });
    } finally {
      setRunning(false);
    }
  };

  return (
    <figure className="my-6 overflow-hidden rounded-lg border border-code-border bg-code">
      <figcaption className="flex h-9 items-center justify-between gap-2 border-b border-code-border px-3">
        <span className="truncate font-mono text-xs text-subtle">{filename ?? language}</span>
        <span className="flex items-center gap-1">
          {runnable ? (
            <button
              type="button"
              onClick={run}
              disabled={running}
              className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-accent hover:bg-accent-soft disabled:opacity-60"
            >
              {running ? <Spinner className="size-3.5" /> : <Play className="size-3.5" aria-hidden />}
              {running ? t.code.running : t.code.run}
            </button>
          ) : null}
          {output ? (
            <button
              type="button"
              onClick={() => {
                setOutput(null);
                setPreview(null);
              }}
              className="inline-flex size-7 items-center justify-center rounded-md text-subtle hover:bg-surface-2 hover:text-fg"
              aria-label={t.code.clear}
              title={t.code.clear}
            >
              <Trash2 className="size-3.5" aria-hidden />
            </button>
          ) : null}
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(code);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
            className="inline-flex size-7 items-center justify-center rounded-md text-subtle hover:bg-surface-2 hover:text-fg"
            aria-label={copied ? t.code.copied : t.code.copy}
            title={copied ? t.code.copied : t.code.copy}
          >
            {copied ? (
              <Check className="size-3.5 text-success" aria-hidden />
            ) : (
              <Copy className="size-3.5" aria-hidden />
            )}
          </button>
        </span>
      </figcaption>
      <div dangerouslySetInnerHTML={{ __html: html }} />
      {runnable ? (
        <CompilerNotice language={language} active={running} className="px-4 not-empty:pb-3" />
      ) : null}
      {preview ? (
        <ReactPreview
          key={preview.run}
          body={preview.body}
          onEntry={(entry) => setOutput((o) => ({ ...o, entries: [...(o?.entries ?? []), entry] }))}
          onDone={({ error }) => {
            if (error)
              setOutput((o) => ({ entries: o?.entries ?? [], error: `${error.name}: ${error.message}` }));
          }}
        />
      ) : null}
      {output && (!preview || output.entries.length > 0 || output.error) ? (
        <ConsoleOutput output={output} label={t.code.output} />
      ) : null}
    </figure>
  );
}
