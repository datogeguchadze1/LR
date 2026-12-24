"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type SaveStatus = { state: "idle" | "saving" | "saved" | "error"; at?: string };

/**
 * Debounced autosave. Changes are queued; while a save is in flight the next one
 * waits, and a failed save keeps the content dirty so "Retry" (or the next edit)
 * sends it again. Used by notes and guided projects.
 */
export function useAutosave<T>(save: (value: T) => Promise<{ ok: boolean; at?: string }>, delay = 800) {
  const [status, setStatus] = useState<SaveStatus>({ state: "idle" });
  const pending = useRef<T | null>(null);
  const inFlight = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  }, [save]);

  const flush = useCallback(async () => {
    if (inFlight.current || pending.current === null) return;
    const value = pending.current;
    pending.current = null;
    inFlight.current = true;
    setStatus({ state: "saving" });
    try {
      const result = await saveRef.current(value);
      if (!result.ok) throw new Error("save failed");
      setStatus({ state: "saved", at: result.at });
    } catch {
      if (pending.current === null) pending.current = value;
      setStatus({ state: "error" });
    } finally {
      inFlight.current = false;
      if (pending.current !== null) timer.current = setTimeout(flush, delay);
    }
  }, [delay]);

  const queue = useCallback(
    (value: T) => {
      pending.current = value;
      clearTimeout(timer.current);
      timer.current = setTimeout(flush, delay);
    },
    [delay, flush],
  );

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (pending.current !== null || inFlight.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      clearTimeout(timer.current);
      // Leaving through a link: save what was typed in the last moment.
      void flush();
    };
  }, [flush]);

  return { status, queue, retry: flush };
}
