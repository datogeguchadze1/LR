"use client";

import { FitAddon } from "@xterm/addon-fit";
import { Terminal as XTerm } from "@xterm/xterm";
import "@xterm/xterm/css/xterm.css";
import { useEffect, useRef } from "react";

export type TerminalHandle = { write: (data: string) => void; size: () => { cols: number; rows: number } };

/** xterm.js terminal; input goes to `onInput`, output is written through the handle. */
export function Terminal({
  onReady,
  onInput,
  onResize,
  label,
}: {
  onReady: (handle: TerminalHandle) => void;
  onInput: (data: string) => void;
  onResize?: (size: { cols: number; rows: number }) => void;
  label: string;
}) {
  const container = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onInput, onResize, onReady });
  useEffect(() => {
    callbacks.current = { onInput, onResize, onReady };
  }, [onInput, onResize, onReady]);

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const dark = document.documentElement.dataset.theme === "dark";
    const term = new XTerm({
      convertEol: true,
      cursorBlink: true,
      fontFamily: "JetBrains Mono, ui-monospace, monospace",
      fontSize: 12.5,
      screenReaderMode: true,
      theme: dark
        ? { background: "#0a0c10", foreground: "#e5e8ec", cursor: "#6aa7ff", selectionBackground: "#1f3a66" }
        : { background: "#f6f7f9", foreground: "#12151a", cursor: "#1d6ae5", selectionBackground: "#cfe0fb" },
    });
    const fit = new FitAddon();
    term.loadAddon(fit);
    term.open(element);
    fit.fit();
    term.textarea?.setAttribute("aria-label", label);
    const input = term.onData((data) => callbacks.current.onInput(data));
    const observer = new ResizeObserver(() => {
      try {
        fit.fit();
        callbacks.current.onResize?.({ cols: term.cols, rows: term.rows });
      } catch {
        // Element hidden.
      }
    });
    observer.observe(element);
    callbacks.current.onReady({
      write: (data) => term.write(data),
      size: () => ({ cols: term.cols, rows: term.rows }),
    });
    return () => {
      input.dispose();
      observer.disconnect();
      term.dispose();
    };
  }, [label]);

  return <div ref={container} className="h-full w-full overflow-hidden bg-code px-2 py-1" />;
}
