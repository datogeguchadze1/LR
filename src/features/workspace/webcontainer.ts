"use client";

import type { FileSystemTree, WebContainer, WebContainerProcess } from "@webcontainer/api";
import type { WorkspaceFiles } from "./files";

/**
 * Single WebContainer per page lifecycle. WebContainer.boot() may only run once
 * at a time; teardown() is called when the workspace unmounts so a later visit
 * can boot again. The boot uses COEP "require-corp", matching the headers set
 * for /playground and /projects in next.config.ts.
 */

let instance: Promise<WebContainer> | null = null;

export type NodeSupport =
  { supported: true } | { supported: false; reason: "isolation" | "browser" | "mobile" };

export function detectNodeSupport(): NodeSupport {
  if (typeof window === "undefined") return { supported: false, reason: "browser" };
  const narrow = window.matchMedia("(max-width: 767px)").matches;
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  if (narrow && coarse) return { supported: false, reason: "mobile" };
  if (!window.crossOriginIsolated || typeof SharedArrayBuffer === "undefined") {
    return { supported: false, reason: "isolation" };
  }
  // Chromium-based browsers have full support; others are treated as unsupported
  // instead of failing later in confusing ways.
  const brands = (navigator as Navigator & { userAgentData?: { brands: { brand: string }[] } }).userAgentData
    ?.brands;
  const chromium = brands
    ? brands.some((b) => /Chromium|Google Chrome|Microsoft Edge/.test(b.brand))
    : /Chrome\//.test(navigator.userAgent);
  if (!chromium) return { supported: false, reason: "browser" };
  return { supported: true };
}

export async function getWebContainer(): Promise<WebContainer> {
  if (!instance) {
    instance = import("@webcontainer/api").then(({ WebContainer }) =>
      WebContainer.boot({ coep: "require-corp", workdirName: "project" }),
    );
    instance.catch(() => {
      instance = null;
    });
  }
  return instance;
}

export async function teardownWebContainer() {
  if (!instance) return;
  const current = instance;
  instance = null;
  try {
    (await current).teardown();
  } catch {
    // Boot failed earlier; nothing to tear down.
  }
}

export function toFileSystemTree(files: WorkspaceFiles, folders: string[] = []): FileSystemTree {
  const tree: FileSystemTree = {};
  const dir = (path: string): FileSystemTree => {
    let node = tree;
    if (!path) return node;
    for (const part of path.split("/")) {
      const existing = node[part];
      if (!existing || !("directory" in existing)) node[part] = { directory: {} };
      node = (node[part] as { directory: FileSystemTree }).directory;
    }
    return node;
  };
  folders.forEach(dir);
  for (const [path, contents] of Object.entries(files)) {
    const i = path.lastIndexOf("/");
    dir(i === -1 ? "" : path.slice(0, i))[path.slice(i + 1)] = { file: { contents } };
  }
  return tree;
}

/** Interactive shell wired to a terminal. */
export async function startShell(
  container: WebContainer,
  size: { cols: number; rows: number },
  onOutput: (data: string) => void,
): Promise<{ process: WebContainerProcess; write: (data: string) => void }> {
  const shell = await container.spawn("jsh", { terminal: size });
  shell.output.pipeTo(new WritableStream({ write: onOutput })).catch(() => undefined);
  const writer = shell.input.getWriter();
  return { process: shell, write: (data) => void writer.write(data) };
}
