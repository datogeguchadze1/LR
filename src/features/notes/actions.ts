"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { AuthError, requireUser } from "@/lib/auth/guards";
import type { Json } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

/**
 * Notes, folders, tags and bookmarks. Every query runs as the signed-in user,
 * so RLS limits all reads and writes to the owner's rows; user_id defaults to
 * auth.uid() in the database and is never taken from the client.
 */

const uuid = z.uuid();
export type Result<T = undefined> = { ok: true; data: T } | { ok: false; error: string };

function fail(error: unknown): { ok: false; error: string } {
  if (error instanceof AuthError) return { ok: false, error: error.code };
  if (error instanceof z.ZodError) return { ok: false, error: "invalid" };
  return { ok: false, error: error instanceof Error ? error.message : "unknown" };
}

export async function createNote(input: {
  lessonId?: string | null;
  folderId?: string | null;
  title?: string;
}): Promise<Result<{ id: string }>> {
  try {
    await requireUser();
    const parsed = z
      .object({ lessonId: uuid.nullish(), folderId: uuid.nullish(), title: z.string().max(200).optional() })
      .parse(input);
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("notes")
      .insert({
        lesson_id: parsed.lessonId ?? null,
        folder_id: parsed.folderId ?? null,
        title: parsed.title ?? "",
      })
      .select("id")
      .single();
    if (error) return { ok: false, error: error.message };
    revalidatePath("/notes");
    return { ok: true, data: { id: data.id } };
  } catch (error) {
    return fail(error);
  }
}

const noteUpdate = z.object({
  title: z.string().max(200).optional(),
  body: z.record(z.string(), z.unknown()).optional(),
  bodyText: z.string().max(200_000).optional(),
  folderId: uuid.nullable().optional(),
  lessonId: uuid.nullable().optional(),
});

/** Autosave target. Returns the server timestamp so the client can show "Saved at". */
export async function updateNote(
  noteId: string,
  input: z.infer<typeof noteUpdate>,
): Promise<Result<{ updatedAt: string }>> {
  try {
    await requireUser();
    uuid.parse(noteId);
    const parsed = noteUpdate.parse(input);
    if (parsed.body && JSON.stringify(parsed.body).length > 1_000_000)
      return { ok: false, error: "too-large" };
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("notes")
      .update({
        ...(parsed.title !== undefined ? { title: parsed.title } : {}),
        ...(parsed.body !== undefined ? { body: parsed.body as NonNullable<Json> } : {}),
        ...(parsed.bodyText !== undefined ? { body_text: parsed.bodyText } : {}),
        ...(parsed.folderId !== undefined ? { folder_id: parsed.folderId } : {}),
        ...(parsed.lessonId !== undefined ? { lesson_id: parsed.lessonId } : {}),
      })
      .eq("id", noteId)
      .select("updated_at")
      .maybeSingle();
    if (error) return { ok: false, error: error.message };
    if (!data) return { ok: false, error: "not-found" };
    return { ok: true, data: { updatedAt: data.updated_at } };
  } catch (error) {
    return fail(error);
  }
}

export async function deleteNote(noteId: string): Promise<Result> {
  try {
    await requireUser();
    uuid.parse(noteId);
    const supabase = await createClient();
    const { error } = await supabase.from("notes").delete().eq("id", noteId);
    if (error) return { ok: false, error: error.message };
    revalidatePath("/notes");
    return { ok: true, data: undefined };
  } catch (error) {
    return fail(error);
  }
}

const folderName = z.string().trim().min(1).max(80);

export async function createFolder(name: string): Promise<Result<{ id: string }>> {
  try {
    await requireUser();
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("note_folders")
      .insert({ name: folderName.parse(name) })
      .select("id")
      .single();
    if (error) return { ok: false, error: error.code === "23505" ? "exists" : error.message };
    revalidatePath("/notes");
    return { ok: true, data: { id: data.id } };
  } catch (error) {
    return fail(error);
  }
}

export async function renameFolder(folderId: string, name: string): Promise<Result> {
  try {
    await requireUser();
    uuid.parse(folderId);
    const supabase = await createClient();
    const { error } = await supabase
      .from("note_folders")
      .update({ name: folderName.parse(name) })
      .eq("id", folderId);
    if (error) return { ok: false, error: error.code === "23505" ? "exists" : error.message };
    revalidatePath("/notes");
    return { ok: true, data: undefined };
  } catch (error) {
    return fail(error);
  }
}

/** Deleting a folder keeps its notes (folder_id is set to null by the foreign key). */
export async function deleteFolder(folderId: string): Promise<Result> {
  try {
    await requireUser();
    uuid.parse(folderId);
    const supabase = await createClient();
    const { error } = await supabase.from("note_folders").delete().eq("id", folderId);
    if (error) return { ok: false, error: error.message };
    revalidatePath("/notes");
    return { ok: true, data: undefined };
  } catch (error) {
    return fail(error);
  }
}

/** Replaces the note's tags; unknown tag names are created for the user. */
export async function setNoteTags(noteId: string, names: string[]): Promise<Result<{ tags: string[] }>> {
  try {
    await requireUser();
    uuid.parse(noteId);
    const clean = [
      ...new Set(
        z
          .array(z.string().trim().min(1).max(40))
          .max(20)
          .parse(names)
          .map((n) => n.toLowerCase()),
      ),
    ];
    const supabase = await createClient();
    if (clean.length) {
      const { error } = await supabase.from("note_tags").upsert(
        clean.map((name) => ({ name })),
        { onConflict: "user_id,name", ignoreDuplicates: true },
      );
      if (error) return { ok: false, error: error.message };
    }
    const { data: tags } = clean.length
      ? await supabase.from("note_tags").select("id, name").in("name", clean)
      : { data: [] as { id: string; name: string }[] };
    await supabase.from("note_tag_links").delete().eq("note_id", noteId);
    if (tags?.length) {
      const { error } = await supabase
        .from("note_tag_links")
        .insert(tags.map((t) => ({ note_id: noteId, tag_id: t.id })));
      if (error) return { ok: false, error: error.message };
    }
    // Remove tags that no note uses any more.
    const { data: unused } = await supabase.from("note_tags").select("id, note_tag_links(note_id)");
    const orphaned = (unused ?? []).filter((t) => t.note_tag_links.length === 0).map((t) => t.id);
    if (orphaned.length) await supabase.from("note_tags").delete().in("id", orphaned);
    revalidatePath("/notes");
    return { ok: true, data: { tags: clean } };
  } catch (error) {
    return fail(error);
  }
}

// Bookmarks ----------------------------------------------------------------

export async function toggleLessonBookmark(
  lessonId: string,
  title: string,
  path: string,
): Promise<Result<{ bookmarked: boolean }>> {
  try {
    await requireUser();
    uuid.parse(lessonId);
    const supabase = await createClient();
    const { data: existing } = await supabase
      .from("bookmarks")
      .select("id")
      .eq("lesson_id", lessonId)
      .maybeSingle();
    if (existing) {
      await supabase.from("bookmarks").delete().eq("id", existing.id);
    } else {
      const { error } = await supabase.from("bookmarks").insert({
        target_type: "lesson",
        lesson_id: lessonId,
        title: z.string().trim().min(1).max(200).parse(title),
      });
      if (error) return { ok: false, error: error.message };
    }
    revalidatePath(path);
    revalidatePath("/bookmarks");
    return { ok: true, data: { bookmarked: !existing } };
  } catch (error) {
    return fail(error);
  }
}

export async function toggleUrlBookmark(
  input: { url: string; title: string; type: "doc" | "resource" },
  path: string,
): Promise<Result<{ bookmarked: boolean }>> {
  try {
    await requireUser();
    const parsed = z
      .object({
        url: z
          .string()
          .max(2000)
          .regex(/^(https:\/\/|\/(?!\/))/),
        title: z.string().trim().min(1).max(200),
        type: z.enum(["doc", "resource"]),
      })
      .parse(input);
    const supabase = await createClient();
    const { data: existing } = await supabase
      .from("bookmarks")
      .select("id")
      .eq("url", parsed.url)
      .maybeSingle();
    if (existing) await supabase.from("bookmarks").delete().eq("id", existing.id);
    else {
      const { error } = await supabase
        .from("bookmarks")
        .insert({ target_type: parsed.type, url: parsed.url, title: parsed.title });
      if (error) return { ok: false, error: error.message };
    }
    revalidatePath(path);
    revalidatePath("/bookmarks");
    return { ok: true, data: { bookmarked: !existing } };
  } catch (error) {
    return fail(error);
  }
}

export async function removeBookmark(bookmarkId: string): Promise<Result> {
  try {
    await requireUser();
    uuid.parse(bookmarkId);
    const supabase = await createClient();
    const { error } = await supabase.from("bookmarks").delete().eq("id", bookmarkId);
    if (error) return { ok: false, error: error.message };
    revalidatePath("/bookmarks");
    return { ok: true, data: undefined };
  } catch (error) {
    return fail(error);
  }
}
