import "server-only";
import { pick } from "@/features/learn/queries";
import type { Locale } from "@/lib/i18n/config";
import { createClient } from "@/lib/supabase/server";

export type NoteSummary = {
  id: string;
  title: string;
  excerpt: string;
  updatedAt: string;
  folderId: string | null;
  tags: string[];
  lesson: { id: string; slug: string; title: string; directionSlug: string; directionTitle: string } | null;
};

export async function listNotes(
  locale: Locale,
  filter: { folder?: string; tag?: string; q?: string; lesson?: string },
): Promise<NoteSummary[]> {
  const supabase = await createClient();
  let query = supabase
    .from("notes")
    .select(
      `id, title, body_text, updated_at, folder_id,
       note_tag_links(note_tags(name)),
       lessons(id, slug, lesson_translations(locale, title),
         topics(modules(directions(slug, direction_translations(locale, title)))))`,
    )
    .order("updated_at", { ascending: false })
    .limit(500);
  if (filter.folder === "none") query = query.is("folder_id", null);
  else if (filter.folder) query = query.eq("folder_id", filter.folder);
  if (filter.lesson) query = query.eq("lesson_id", filter.lesson);
  if (filter.q && filter.q.trim().length >= 2) {
    // Prefix search on the generated tsvector; RLS keeps it to the owner's notes.
    const terms = filter.q
      .toLowerCase()
      .split(/[^\p{L}\p{N}_$]+/u)
      .filter(Boolean)
      .slice(0, 8)
      .map((w) => `${w}:*`)
      .join(" & ");
    if (terms) query = query.textSearch("search", terms, { config: "simple" });
  }
  const { data } = await query;
  const notes = (data ?? []).map((n) => {
    const lesson = n.lessons;
    const direction = lesson?.topics?.modules?.directions;
    return {
      id: n.id,
      title: n.title,
      excerpt: n.body_text.slice(0, 180),
      updatedAt: n.updated_at,
      folderId: n.folder_id,
      tags: n.note_tag_links.flatMap((l) => (l.note_tags ? [l.note_tags.name] : [])).sort(),
      lesson:
        lesson && direction
          ? {
              id: lesson.id,
              slug: lesson.slug,
              title: pick(lesson.lesson_translations, locale)?.title ?? lesson.slug,
              directionSlug: direction.slug,
              directionTitle: pick(direction.direction_translations, locale)?.title ?? direction.slug,
            }
          : null,
    };
  });
  return filter.tag ? notes.filter((n) => n.tags.includes(filter.tag!)) : notes;
}

export async function listFoldersAndTags() {
  const supabase = await createClient();
  const [{ data: folders }, { data: tags }] = await Promise.all([
    supabase.from("note_folders").select("id, name").order("name"),
    supabase.from("note_tags").select("name").order("name"),
  ]);
  return { folders: folders ?? [], tags: (tags ?? []).map((t) => t.name) };
}

export async function getNote(noteId: string, locale: Locale) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("notes")
    .select(
      `id, title, body, updated_at, folder_id, lesson_id,
       note_tag_links(note_tags(name)),
       lessons(slug, lesson_translations(locale, title), topics(modules(directions(slug))))`,
    )
    .eq("id", noteId)
    .maybeSingle();
  if (!data) return null;
  return {
    id: data.id,
    title: data.title,
    body: (data.body ?? { type: "doc", content: [] }) as Record<string, unknown>,
    updatedAt: data.updated_at,
    folderId: data.folder_id,
    tags: data.note_tag_links.flatMap((l) => (l.note_tags ? [l.note_tags.name] : [])).sort(),
    lesson: data.lessons
      ? {
          id: data.lesson_id!,
          title: pick(data.lessons.lesson_translations, locale)?.title ?? data.lessons.slug,
          href: `/learn/${data.lessons.topics?.modules?.directions?.slug}/${data.lessons.slug}`,
        }
      : null,
  };
}
