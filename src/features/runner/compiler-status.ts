import { useSyncExternalStore } from "react";

/** Whether the TypeScript compiler, a large download, has been loaded on this page. */
let loaded = false;
const listeners = new Set<() => void>();

export function markCompilerLoaded() {
  if (loaded) return;
  loaded = true;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useCompilerLoaded(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => loaded,
    () => false,
  );
}
