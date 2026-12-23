import { useSyncExternalStore } from "react";

/** Which large downloads, the TypeScript compiler and Python, have been loaded on this page. */
const loaded = { compiler: false, python: false };
const listeners = new Set<() => void>();

function mark(what: keyof typeof loaded) {
  if (loaded[what]) return;
  loaded[what] = true;
  for (const listener of listeners) listener();
}

export const markCompilerLoaded = () => mark("compiler");
export const markPythonLoaded = () => mark("python");

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useLoaded(what: keyof typeof loaded): boolean {
  return useSyncExternalStore(
    subscribe,
    () => loaded[what],
    () => false,
  );
}
