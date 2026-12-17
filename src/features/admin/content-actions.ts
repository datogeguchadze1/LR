"use server";

import { revalidatePath } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { document as documentSchema, documentToText } from "@/features/content/blocks";
import { AuthError, requireAdmin } from "@/lib/auth/guards";
import type { Json } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

/**
 * Curriculum management. Runs as the admin user; RLS policies grant the admin
 * full access to curriculum tables and nobody else. Every action also calls
 * requireAdmin() first.
 */

type J = NonNullable<Json>;
export type ContentResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string };

const uuid = z.uuid();
const slug = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  .max(80);
const localized = z.object({ en: z.string().trim().min(1).max(160), ka: z.string().trim().max(160) });
const summaries = z.object({ en: z.string().trim().max(800), ka: z.string().trim().max(800) });
const status = z.enum(["draft", "published", "archived"]);

function fail(error: unknown): { ok: false; error: string } {
  if (error instanceof AuthError) return { ok: false, error: error.code };
  if (error instanceof z.ZodError) return { ok: false, error: "invalid" };
  const message = error instanceof Error ? error.message : String(error);
  return { ok: false, error: /duplicate key|23505/.test(message) ? "slug-taken" : message };
}

async function db() {
  await requireAdmin();
  return createClient();
}

function refresh() {
  revalidatePath("/admin", "layout");
  revalidatePath("/learn", "layout");
}

/** For dynamic table names (validated by zod above); the typed client cannot express them. */
async function untyped(): Promise<SupabaseClient> {
  return (await db()) as unknown as SupabaseClient;
}

async function one<T>(
  promise: PromiseLike<{ data: T; error: { message: string; code?: string } | null }>,
): Promise<NonNullable<T>> {
  const data = await check(promise);
  if (data === null || data === undefined) throw new Error("not-found");
  return data as NonNullable<T>;
}

async function check<T>(promise: PromiseLike<{ data: T; error: { message: string; code?: string } | null }>) {
  const { data, error } = await promise;
  if (error) throw new Error(error.code === "23505" ? "slug-taken" : error.message);
  return data;
}

/** Writes translations for locales that have a title. */
async function writeTranslations(
  table: "direction_translations" | "module_translations" | "topic_translations",
  key: "direction_id" | "module_id" | "topic_id",
  id: string,
  titles: z.infer<typeof localized>,
  sums: z.infer<typeof summaries>,
) {
  const supabase = await createClient();
  for (const locale of ["en", "ka"] as const) {
    if (!titles[locale]) {
      await supabase
        .from(table)
        .delete()
        .eq(key as never, id)
        .eq("locale", locale);
      continue;
    }
    await check(
      supabase
        .from(table)
        .upsert({ [key]: id, locale, title: titles[locale], summary: sums[locale] } as never),
    );
  }
}

// ---------------------------------------------------------------------------
// Tree entities

const directionInput = z.object({
  id: uuid.optional(),
  slug,
  kind: z.enum(["core", "specialization"]),
  icon: z.string().regex(/^[a-z0-9-]{1,40}$/),
  title: localized,
  summary: summaries,
  prerequisites: z.array(uuid).max(20),
});

export async function saveDirection(
  input: z.input<typeof directionInput>,
): Promise<ContentResult<{ id: string }>> {
  try {
    const supabase = await db();
    const data = directionInput.parse(input);
    let id = data.id;
    if (id) {
      await check(
        supabase
          .from("directions")
          .update({ slug: data.slug, kind: data.kind, icon: data.icon })
          .eq("id", id),
      );
    } else {
      const { data: max } = await supabase
        .from("directions")
        .select("position")
        .eq("kind", data.kind)
        .order("position", { ascending: false })
        .limit(1)
        .maybeSingle();
      const row = await one(
        supabase
          .from("directions")
          .insert({ slug: data.slug, kind: data.kind, icon: data.icon, position: (max?.position ?? 0) + 1 })
          .select("id")
          .single(),
      );
      id = row.id;
    }
    await writeTranslations("direction_translations", "direction_id", id, data.title, data.summary);
    await supabase.from("direction_prerequisites").delete().eq("direction_id", id);
    const prereqs = data.prerequisites.filter((p) => p !== id);
    if (prereqs.length) {
      await check(
        supabase
          .from("direction_prerequisites")
          .insert(prereqs.map((p) => ({ direction_id: id!, prerequisite_id: p }))),
      );
    }
    refresh();
    return { ok: true, data: { id } };
  } catch (error) {
    return fail(error);
  }
}

const childInput = z.object({
  id: uuid.optional(),
  parentId: uuid,
  slug,
  title: localized,
  summary: summaries,
});

export async function saveModule(input: z.input<typeof childInput>): Promise<ContentResult<{ id: string }>> {
  try {
    const supabase = await db();
    const data = childInput.parse(input);
    let id = data.id;
    if (id) await check(supabase.from("modules").update({ slug: data.slug }).eq("id", id));
    else {
      const { count } = await supabase
        .from("modules")
        .select("id", { count: "exact", head: true })
        .eq("direction_id", data.parentId);
      id = (
        await one(
          supabase
            .from("modules")
            .insert({ direction_id: data.parentId, slug: data.slug, position: count ?? 0 })
            .select("id")
            .single(),
        )
      ).id;
    }
    await writeTranslations("module_translations", "module_id", id, data.title, data.summary);
    refresh();
    return { ok: true, data: { id } };
  } catch (error) {
    return fail(error);
  }
}

export async function saveTopic(input: z.input<typeof childInput>): Promise<ContentResult<{ id: string }>> {
  try {
    const supabase = await db();
    const data = childInput.parse(input);
    let id = data.id;
    if (id) await check(supabase.from("topics").update({ slug: data.slug }).eq("id", id));
    else {
      const { count } = await supabase
        .from("topics")
        .select("id", { count: "exact", head: true })
        .eq("module_id", data.parentId);
      id = (
        await one(
          supabase
            .from("topics")
            .insert({ module_id: data.parentId, slug: data.slug, position: count ?? 0 })
            .select("id")
            .single(),
        )
      ).id;
    }
    await writeTranslations("topic_translations", "topic_id", id, data.title, data.summary);
    refresh();
    return { ok: true, data: { id } };
  } catch (error) {
    return fail(error);
  }
}

/** New lessons start as drafts with an empty draft document for both languages. */
export async function createLesson(input: {
  topicId: string;
  slug: string;
  titleEn: string;
  titleKa: string;
}): Promise<ContentResult<{ id: string }>> {
  try {
    const supabase = await db();
    const data = z
      .object({
        topicId: uuid,
        slug,
        titleEn: z.string().trim().min(1).max(160),
        titleKa: z.string().trim().max(160),
      })
      .parse(input);
    const { count } = await supabase
      .from("lessons")
      .select("id", { count: "exact", head: true })
      .eq("topic_id", data.topicId);
    const lesson = await one(
      supabase
        .from("lessons")
        .insert({ topic_id: data.topicId, slug: data.slug, position: count ?? 0, status: "draft" })
        .select("id")
        .single(),
    );
    for (const [locale, title] of [
      ["en", data.titleEn],
      ["ka", data.titleKa],
    ] as const) {
      if (!title) continue;
      await check(
        supabase.from("content_drafts").upsert({
          entity_type: "lesson",
          entity_id: lesson.id,
          locale,
          data: { title, summary: "", objectives: [], body: { blocks: [] }, versionNotes: "" },
        }),
      );
    }
    refresh();
    return { ok: true, data: { id: lesson.id } };
  } catch (error) {
    return fail(error);
  }
}

const entity = z.enum(["directions", "modules", "topics", "lessons"]);

export async function setEntityStatus(
  table: z.input<typeof entity>,
  id: string,
  next: z.input<typeof status>,
): Promise<ContentResult> {
  try {
    const supabase = await untyped();
    await check(
      supabase
        .from(entity.parse(table))
        .update({
          status: status.parse(next),
          ...(table === "lessons" && next === "published" ? { published_at: new Date().toISOString() } : {}),
        })
        .eq("id", uuid.parse(id)),
    );
    refresh();
    return { ok: true, data: undefined };
  } catch (error) {
    return fail(error);
  }
}

const parentColumn = {
  directions: "kind",
  modules: "direction_id",
  topics: "module_id",
  lessons: "topic_id",
} as const;

/** Swaps the item with its neighbour among siblings. */
export async function moveEntity(
  table: z.input<typeof entity>,
  id: string,
  dir: "up" | "down",
): Promise<ContentResult> {
  try {
    const supabase = await untyped();
    const t = entity.parse(table);
    const column = parentColumn[t];
    const { data: self } = await supabase
      .from(t)
      .select(`id, position, ${column}`)
      .eq("id", uuid.parse(id))
      .single();
    if (!self) return { ok: false, error: "not-found" };
    const parentValue = (self as unknown as Record<string, string>)[column];
    const { data: siblings } = await supabase
      .from(t)
      .select("id, position")
      .eq(column, parentValue)
      .order("position");
    const list = (siblings ?? []) as { id: string; position: number }[];
    const index = list.findIndex((s) => s.id === id);
    const other = list[dir === "up" ? index - 1 : index + 1];
    if (!other) return { ok: true, data: undefined };
    // Normalise positions first so swaps are always well defined.
    const reordered = [...list];
    reordered.splice(index, 1);
    reordered.splice(dir === "up" ? index - 1 : index + 1, 0, list[index]);
    for (const [position, item] of reordered.entries()) {
      await check(supabase.from(t).update({ position }).eq("id", item.id));
    }
    refresh();
    return { ok: true, data: undefined };
  } catch (error) {
    return fail(error);
  }
}

export async function deleteEntity(table: z.input<typeof entity>, id: string): Promise<ContentResult> {
  try {
    const supabase = await untyped();
    await check(supabase.from(entity.parse(table)).delete().eq("id", uuid.parse(id)));
    refresh();
    return { ok: true, data: undefined };
  } catch (error) {
    return fail(error);
  }
}

// ---------------------------------------------------------------------------
// Lesson settings and references

const slugList = z.array(slug).max(30);
const settingsInput = z.object({
  slug,
  difficulty: z.enum(["beginner", "intermediate", "advanced", "expert"]),
  minutes: z.number().int().min(1).max(600),
  completion: z.object({
    read: z.boolean(),
    knowledgeCheck: z.boolean(),
    exercises: z.union([z.literal("all"), slugList]).nullable(),
  }),
  prerequisites: slugList,
  related: slugList,
  version: z.object({
    ecmascript: z.string().max(120),
    node: z.string().max(120),
    browsers: z.string().max(200),
    deprecated: z.array(z.string().max(300)).max(20),
  }),
});

export async function saveLessonSettings(
  lessonId: string,
  input: z.input<typeof settingsInput>,
): Promise<ContentResult> {
  try {
    const supabase = await db();
    const data = settingsInput.parse(input);
    uuid.parse(lessonId);
    const completion: Record<string, unknown> = {
      read: data.completion.read,
      knowledgeCheck: data.completion.knowledgeCheck,
    };
    if (data.completion.exercises) completion.exercises = data.completion.exercises;
    await check(
      supabase
        .from("lessons")
        .update({
          slug: data.slug,
          difficulty: data.difficulty,
          estimated_minutes: data.minutes,
          completion_rule: completion as J,
        })
        .eq("id", lessonId),
    );

    // Language-neutral version facts live in every translation's version_info.
    const { data: translations } = await supabase
      .from("lesson_translations")
      .select("locale, version_info")
      .eq("lesson_id", lessonId);
    for (const tr of translations ?? []) {
      const current = (tr.version_info ?? {}) as Record<string, unknown>;
      await check(
        supabase
          .from("lesson_translations")
          .update({ version_info: { ...current, ...data.version } as J })
          .eq("lesson_id", lessonId)
          .eq("locale", tr.locale),
      );
    }

    for (const [table, column, slugs] of [
      ["lesson_prerequisites", "prerequisite_id", data.prerequisites],
      ["lesson_related", "related_id", data.related],
    ] as const) {
      await supabase.from(table).delete().eq("lesson_id", lessonId);
      if (!slugs.length) continue;
      const { data: targets } = await supabase.from("lessons").select("id, slug").in("slug", slugs);
      const unknown = slugs.filter((s) => !targets?.some((t) => t.slug === s));
      if (unknown.length) return { ok: false, error: `unknown lessons: ${unknown.join(", ")}` };
      const rows = (targets ?? [])
        .filter((t) => t.id !== lessonId)
        .map((t) => ({ lesson_id: lessonId, [column]: t.id }));
      if (rows.length) await check(supabase.from(table).insert(rows as never));
    }
    refresh();
    return { ok: true, data: undefined };
  } catch (error) {
    return fail(error);
  }
}

const referencesInput = z
  .array(
    z.object({
      title: z.string().trim().min(1).max(200),
      url: z
        .string()
        .trim()
        .regex(/^https:\/\/\S+$/)
        .max(2000),
      source: z.string().trim().min(1).max(60),
    }),
  )
  .max(30);

export async function saveReferences(
  lessonId: string,
  input: z.input<typeof referencesInput>,
): Promise<ContentResult> {
  try {
    const supabase = await db();
    const refs = referencesInput.parse(input);
    uuid.parse(lessonId);
    await check(supabase.from("lesson_references").delete().eq("lesson_id", lessonId));
    if (refs.length) {
      await check(
        supabase
          .from("lesson_references")
          .insert(refs.map((r, position) => ({ ...r, lesson_id: lessonId, position }))),
      );
    }
    refresh();
    return { ok: true, data: undefined };
  } catch (error) {
    return fail(error);
  }
}

// ---------------------------------------------------------------------------
// Drafts, publishing and version history

const draftInput = z.object({
  title: z.string().trim().min(1).max(160),
  summary: z.string().trim().max(800),
  objectives: z.array(z.string().trim().min(1).max(300)).max(12),
  body: documentSchema,
  versionNotes: z.string().max(1000),
});
export type LessonDraft = z.infer<typeof draftInput>;
const locale = z.enum(["en", "ka"]);

export async function saveLessonDraft(
  lessonId: string,
  loc: "en" | "ka",
  input: LessonDraft,
): Promise<ContentResult<{ savedAt: string }>> {
  try {
    const supabase = await db();
    const data = draftInput.parse(input);
    const row = await one(
      supabase
        .from("content_drafts")
        .upsert({
          entity_type: "lesson",
          entity_id: uuid.parse(lessonId),
          locale: locale.parse(loc),
          data: data as unknown as J,
        })
        .select("updated_at")
        .single(),
    );
    revalidatePath(`/admin/lessons/${lessonId}`);
    return { ok: true, data: { savedAt: row.updated_at } };
  } catch (error) {
    return fail(error);
  }
}

export async function discardLessonDraft(lessonId: string, loc: "en" | "ka"): Promise<ContentResult> {
  try {
    const supabase = await db();
    await check(
      supabase
        .from("content_drafts")
        .delete()
        .eq("entity_type", "lesson")
        .eq("entity_id", uuid.parse(lessonId))
        .eq("locale", locale.parse(loc)),
    );
    revalidatePath(`/admin/lessons/${lessonId}`);
    return { ok: true, data: undefined };
  } catch (error) {
    return fail(error);
  }
}

/** Copies the draft into the published translation, bumps the version and stores a snapshot. */
export async function publishLessonDraft(
  lessonId: string,
  loc: "en" | "ka",
): Promise<ContentResult<{ version: number }>> {
  try {
    const supabase = await db();
    uuid.parse(lessonId);
    locale.parse(loc);
    const { data: draft } = await supabase
      .from("content_drafts")
      .select("data")
      .eq("entity_type", "lesson")
      .eq("entity_id", lessonId)
      .eq("locale", loc)
      .maybeSingle();
    if (!draft) return { ok: false, error: "no-draft" };
    const data = draftInput.parse(draft.data);

    const lesson = await one(supabase.from("lessons").select("content_version").eq("id", lessonId).single());
    const { data: existing } = await supabase
      .from("lesson_translations")
      .select("version_info")
      .eq("lesson_id", lessonId)
      .eq("locale", loc)
      .maybeSingle();
    const version = lesson.content_version + 1;
    const versionInfo = {
      ...((existing?.version_info ?? {}) as Record<string, unknown>),
      notes: data.versionNotes || undefined,
    };

    await check(
      supabase.from("lesson_translations").upsert({
        lesson_id: lessonId,
        locale: loc,
        title: data.title,
        summary: data.summary,
        objectives: data.objectives,
        body: data.body as unknown as J,
        body_text: documentToText(data.body),
        version_info: versionInfo as J,
        status: "published",
      }),
    );
    await check(supabase.from("lessons").update({ content_version: version }).eq("id", lessonId));
    await check(
      supabase.from("content_versions").insert({
        entity_type: "lesson",
        entity_id: lessonId,
        locale: loc,
        version,
        snapshot: data as unknown as J,
        note: "Published from the CMS",
      }),
    );
    await supabase
      .from("content_drafts")
      .delete()
      .eq("entity_type", "lesson")
      .eq("entity_id", lessonId)
      .eq("locale", loc);
    refresh();
    return { ok: true, data: { version } };
  } catch (error) {
    return fail(error);
  }
}

/** Restoring never changes the live lesson; it copies an old snapshot into the draft. */
export async function restoreLessonVersion(versionId: string): Promise<ContentResult> {
  try {
    const supabase = await db();
    const row = await one(
      supabase
        .from("content_versions")
        .select("entity_id, locale, snapshot")
        .eq("id", uuid.parse(versionId))
        .single(),
    );
    const snapshot = row.snapshot as Record<string, unknown>;
    const data = draftInput.parse({
      title: snapshot.title,
      summary: snapshot.summary ?? "",
      objectives: snapshot.objectives ?? [],
      body: snapshot.body,
      versionNotes: snapshot.versionNotes ?? "",
    });
    await check(
      supabase.from("content_drafts").upsert({
        entity_type: "lesson",
        entity_id: row.entity_id,
        locale: row.locale,
        data: data as unknown as J,
      }),
    );
    revalidatePath(`/admin/lessons/${row.entity_id}`);
    return { ok: true, data: undefined };
  } catch (error) {
    return fail(error);
  }
}
