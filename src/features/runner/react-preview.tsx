"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n/client";
import type { ReactResponse } from "./react-main";
import { connect, loadReactKit, sandboxDocument } from "./react-sandbox";
import type { ConsoleEntry } from "./worker-main";

const MAX_HEIGHT = 480;

/**
 * Shows the component `App` of compiled React code in a sandboxed iframe. Give it
 * a new `key` for every run. It stays invisible if the code has no `App`.
 */
export function ReactPreview({
  body,
  onEntry,
  onDone,
}: {
  body: string;
  onEntry?: (entry: ConsoleEntry) => void;
  onDone?: (response: ReactResponse) => void;
}) {
  const { t } = useI18n();
  const ref = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(0);
  const [visible, setVisible] = useState(false);
  const handlers = useRef({ onEntry, onDone });
  useEffect(() => {
    handlers.current = { onEntry, onDone };
  }, [onEntry, onDone]);

  useEffect(() => {
    const iframe = ref.current;
    if (!iframe) return;
    let disconnect = () => {};
    let cancelled = false;
    loadReactKit().then(
      (kit) => {
        if (cancelled) return;
        const request = { mode: "preview" as const, body, source: "", tests: [] };
        disconnect = connect(iframe, kit, request, {
          onEntry: (entry) => handlers.current.onEntry?.(entry),
          onHeight: (next) => setHeight(Math.min(next, MAX_HEIGHT)),
          onResponse: (response) => {
            setVisible(response.hasApp);
            handlers.current.onDone?.(response);
          },
        });
        iframe.srcdoc = sandboxDocument(document.documentElement.dataset.theme === "dark");
      },
      (error: unknown) =>
        handlers.current.onDone?.({
          console: [],
          durationMs: 0,
          hasApp: false,
          error: { name: "Error", message: error instanceof Error ? error.message : String(error) },
        }),
    );
    return () => {
      cancelled = true;
      disconnect();
    };
  }, [body]);

  return (
    <div
      className={visible ? "border-t border-code-border bg-bg" : "h-0 overflow-hidden"}
      aria-hidden={!visible}
    >
      <p className="px-4 pt-3 text-[0.6875rem] font-semibold tracking-wide text-subtle uppercase">
        {t.code.preview}
      </p>
      <iframe
        ref={ref}
        title={t.code.preview}
        sandbox="allow-scripts allow-forms"
        tabIndex={visible ? 0 : -1}
        className="block w-full border-0"
        style={{ height: Math.max(height, 40) }}
      />
    </div>
  );
}
