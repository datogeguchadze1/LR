"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { normalizePath } from "@/features/workspace/files";
import { AuthError, requireUser } from "@/lib/auth/guards";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { MAX_FILE_BYTES, MAX_FILES, MAX_PROJECT_BYTES } from "./limits";

/**
 * Project persistence. Metadata lives in Postgres (RLS: owner only); file
 * contents live in the private "project-files" bucket under <user>/<project>/.
 *
 * Saving is two steps so large projects never pass through a server function body:
 *   1. prepareSave: validate the manifest, check ownership and limits, issue signed
 *      upload URLs for changed files only.
 *   2. commitSave: verify every uploaded object's size, then record metadata.
 * The database triggers enforce the 20-project and 50 MB limits again.
 */

const BUCKET = "project-files";
const uuid = z.uuid();
const name = z.string().trim().min(1).max(80);

const manifestSchema = z
  .array(
    z.object({
      path: z.string().min(1).max(400),
      size: z.number().int().min(0).max(MAX_FILE_BYTES),
      sha256: z.string().regex(/^[0-9a-f]{64}$/),
    }),
  )
  .max(MAX_FILES);
const foldersSchema = z.array(z.string().min(1).max(400)).max(500);

export type Manifest = z.infer<typeof manifestSchema>;
export type Result<T = undefined> = { ok: true; data: T } | { ok: false; error: string };

function fail(error: unknown): { ok: false; error: string } {
  if (error instanceof AuthError) return { ok: false, error: error.code };
  if (error instanceof Error) return { ok: false, error: error.message };
  return { ok: false, error: "unknown" };
}

function objectPath(userId: string, projectId: string, path: string) {
  return `${userId}/${projectId}/${path}`;
}

/** Validates and normalises a manifest; throws with a short error code. */
function validateManifest(input: unknown, folderInput: unknown) {
  const manifest = manifestSchema.parse(input);
  const folders = foldersSchema.parse(folderInput);
  const seen = new Set<string>();
  let total = 0;
  const files = manifest.map((f) => {
    const path = normalizePath(f.path);
    if (!path) throw new Error("unsafe-path");
    if (seen.has(path)) throw new Error("duplicate-path");
    seen.add(path);
    total += f.size;
    return { ...f, path };
  });
  if (total > MAX_PROJECT_BYTES) throw new Error("project-too-large");
  const cleanFolders = folders.map((f) => {
    const path = normalizePath(f);
    if (!path) throw new Error("unsafe-path");
    return path;
  });
  return { files, folders: [...new Set(cleanFolders)].sort() };
}

/** Ownership check through RLS: the row is only visible to its owner. */
async function ownedProject(projectId: string) {
  if (!uuid.safeParse(projectId).success) throw new Error("not-found");
  const supabase = await createClient();
  const { data } = await supabase
    .from("projects")
    .select("id, user_id, name, kind")
    .eq("id", projectId)
    .maybeSingle();
  if (!data) throw new Error("not-found");
  return data;
}

export async function createProject(input: {
  name: string;
  kind: "browser" | "node";
}): Promise<Result<{ id: string }>> {
  try {
    await requireUser();
    const parsed = z.object({ name, kind: z.enum(["browser", "node"]) }).parse(input);
    const supabase = await createClient();
    const { data, error } = await supabase.from("projects").insert(parsed).select("id").single();
    if (error) {
      if (error.message.includes("project limit")) return { ok: false, error: "limit" };
      if (error.code === "23505") return { ok: false, error: "name-taken" };
      return { ok: false, error: error.message };
    }
    revalidatePath("/projects");
    return { ok: true, data: { id: data.id } };
  } catch (error) {
    return fail(error);
  }
}

export async function renameProject(projectId: string, newName: string): Promise<Result> {
  try {
    await requireUser();
    await ownedProject(projectId);
    const parsed = name.parse(newName);
    const supabase = await createClient();
    const { error } = await supabase.from("projects").update({ name: parsed }).eq("id", projectId);
    if (error) return { ok: false, error: error.code === "23505" ? "name-taken" : error.message };
    revalidatePath("/projects");
    revalidatePath(`/projects/${projectId}`);
    return { ok: true, data: undefined };
  } catch (error) {
    return fail(error);
  }
}

export async function deleteProject(projectId: string): Promise<Result> {
  try {
    const user = await requireUser();
    await ownedProject(projectId);
    const supabase = await createClient();
    const { data: files } = await supabase.from("project_files").select("path").eq("project_id", projectId);
    const admin = createAdminClient();
    const paths = (files ?? []).map((f) => objectPath(user.id, projectId, f.path));
    for (let i = 0; i < paths.length; i += 100) {
      await admin.storage.from(BUCKET).remove(paths.slice(i, i + 100));
    }
    const { error } = await supabase.from("projects").delete().eq("id", projectId);
    if (error) return { ok: false, error: error.message };
    revalidatePath("/projects");
    return { ok: true, data: undefined };
  } catch (error) {
    return fail(error);
  }
}

export type UploadTicket = { path: string; objectPath: string; token: string };

export async function prepareSave(
  projectId: string,
  manifest: Manifest,
  folders: string[],
): Promise<Result<{ uploads: UploadTicket[] }>> {
  try {
    const user = await requireUser();
    await ownedProject(projectId);
    const { files } = validateManifest(manifest, folders);

    const supabase = await createClient();
    const { data: existing } = await supabase
      .from("project_files")
      .select("path, sha256")
      .eq("project_id", projectId);
    const known = new Map((existing ?? []).map((f) => [f.path, f.sha256]));
    const changed = files.filter((f) => known.get(f.path) !== f.sha256);

    const admin = createAdminClient();
    const uploads: UploadTicket[] = [];
    for (const file of changed) {
      const target = objectPath(user.id, projectId, file.path);
      const { data, error } = await admin.storage
        .from(BUCKET)
        .createSignedUploadUrl(target, { upsert: true });
      if (error || !data) return { ok: false, error: "sign-failed" };
      uploads.push({ path: file.path, objectPath: data.path, token: data.token });
    }
    return { ok: true, data: { uploads } };
  } catch (error) {
    return fail(error);
  }
}

export async function commitSave(projectId: string, manifest: Manifest, folders: string[]): Promise<Result> {
  try {
    const user = await requireUser();
    await ownedProject(projectId);
    const { files, folders: cleanFolders } = validateManifest(manifest, folders);

    const supabase = await createClient();
    const { data: existing } = await supabase
      .from("project_files")
      .select("path, sha256")
      .eq("project_id", projectId);
    const known = new Map((existing ?? []).map((f) => [f.path, f.sha256]));
    const changed = files.filter((f) => known.get(f.path) !== f.sha256);
    const admin = createAdminClient();

    // The browser could have uploaded anything to a signed URL; check real sizes.
    for (const file of changed) {
      const { data, error } = await admin.storage
        .from(BUCKET)
        .info(objectPath(user.id, projectId, file.path));
      if (error || !data || Number(data.size) !== file.size) return { ok: false, error: "upload-mismatch" };
    }

    const keep = new Set(files.map((f) => f.path));
    const removed = (existing ?? []).filter((f) => !keep.has(f.path)).map((f) => f.path);

    if (removed.length) {
      const { error } = await admin
        .from("project_files")
        .delete()
        .eq("project_id", projectId)
        .in("path", removed);
      if (error) return { ok: false, error: error.message };
      await admin.storage.from(BUCKET).remove(removed.map((p) => objectPath(user.id, projectId, p)));
    }
    if (files.length) {
      const { error } = await admin.from("project_files").upsert(
        files.map((f) => ({
          project_id: projectId,
          path: f.path,
          size_bytes: f.size,
          sha256: f.sha256,
          updated_at: new Date().toISOString(),
        })),
        { onConflict: "project_id,path" },
      );
      if (error)
        return {
          ok: false,
          error: error.message.includes("total_bytes") ? "project-too-large" : error.message,
        };
    }
    await admin.from("projects").update({ folders: cleanFolders }).eq("id", projectId).eq("user_id", user.id);
    revalidatePath("/projects");
    return { ok: true, data: undefined };
  } catch (error) {
    return fail(error);
  }
}
