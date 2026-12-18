"use client";

import { byteLength, type WorkspaceFiles } from "@/features/workspace/files";
import { createClient } from "@/lib/supabase/client";
import { commitSave, prepareSave, type Manifest } from "./actions";

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function buildManifest(files: WorkspaceFiles): Promise<Manifest> {
  return Promise.all(
    Object.entries(files).map(async ([path, content]) => ({
      path,
      size: byteLength(content),
      sha256: await sha256(content),
    })),
  );
}

/** Saves the workspace to a permanent project. Only changed files are uploaded. */
export async function saveProject(
  projectId: string,
  files: WorkspaceFiles,
  folders: string[],
): Promise<{ ok: boolean; error?: string }> {
  const manifest = await buildManifest(files);
  const prepared = await prepareSave(projectId, manifest, folders);
  if (!prepared.ok) return { ok: false, error: prepared.error };

  const supabase = createClient();
  const storage = supabase.storage.from("project-files");
  const queue = [...prepared.data.uploads];
  const workers = Array.from({ length: Math.min(4, queue.length) }, async () => {
    for (let ticket = queue.shift(); ticket; ticket = queue.shift()) {
      const body = new Blob([files[ticket.path]], { type: "text/plain;charset=utf-8" });
      // max-age=0: a reload right after saving must not get a cached older copy.
      const { error } = await storage.uploadToSignedUrl(ticket.objectPath, ticket.token, body, {
        upsert: true,
        cacheControl: "0",
      });
      if (error) throw new Error("upload-failed");
    }
  });
  try {
    await Promise.all(workers);
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "upload-failed" };
  }

  const committed = await commitSave(projectId, manifest, folders);
  return committed.ok ? { ok: true } : { ok: false, error: committed.error };
}

/** Downloads every file of a project the current user owns (Storage RLS allows only the owner). */
export async function loadProjectFiles(
  userId: string,
  projectId: string,
  paths: string[],
): Promise<WorkspaceFiles> {
  const supabase = createClient();
  const storage = supabase.storage.from("project-files");
  // Files are overwritten in place and hosted Storage can serve an older copy even with
  // max-age=0. A stale load could be saved back over newer work, so bypass every cache.
  const cacheNonce = crypto.randomUUID();
  const entries = await Promise.all(
    paths.map(async (path) => {
      const { data, error } = await storage.download(
        `${userId}/${projectId}/${path}`,
        { cacheNonce },
        { cache: "no-store" },
      );
      if (error || !data) throw new Error(`Could not load ${path}`);
      return [path, await data.text()] as const;
    }),
  );
  return Object.fromEntries(entries);
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
