"use server";

import { z } from "zod";
import { pick } from "@/features/learn/queries";
import { requireUser } from "@/lib/auth/guards";
import { getLocale } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";

export type SearchKind = "lesson" | "exercise" | "note" | "project";
export type SearchHit = {
  kind: SearchKind;
  id: string;
  title: string;
  /** Plain text with <<match>> markers from ts_headline; rendered without HTML. */
  snippet: string;
  url: string;
  difficulty: string | null;
};

const input = z.object({
  query: z.string().trim().min(2).max(200),
  kinds: z
    .array(z.enum(["lesson", "exercise", "note", "project"]))
    .min(1)
    .max(4),
  direction: z.uuid().nullable(),
  difficulty: z.enum(["beginner", "intermediate", "advanced", "expert"]).nullable(),
});

/**
 * Global search. search_all() runs with the caller's rights, so notes and
 * projects are limited to the signed-in user's own rows by RLS and an explicit
 * auth.uid() filter, and lessons to published content.
 */
export async function search(raw: z.input<typeof input>): Promise<SearchHit[]> {
  await requireUser();
  const parsed = input.safeParse(raw);
  if (!parsed.success) return [];
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("search_all", {
    p_query: parsed.data.query,
    p_locale: await getLocale(),
    p_kinds: parsed.data.kinds,
    p_direction: parsed.data.direction ?? undefined,
    p_difficulty: parsed.data.difficulty ?? undefined,
    p_limit: 30,
  });
  if (error) return [];
  return (data ?? []).map((row) => ({
    kind: row.kind as SearchKind,
    id: row.id,
    title: row.title,
    snippet: (row.snippet ?? "").slice(0, 300),
    url: row.url,
    difficulty: row.difficulty,
  }));
}

export async function searchFilters(): Promise<{ id: string; title: string }[]> {
  await requireUser();
  const locale = await getLocale();
  const supabase = await createClient();
  const { data } = await supabase
    .from("directions")
    .select("id, kind, position, direction_translations(locale, title)")
    .order("kind")
    .order("position");
  return (data ?? []).map((d) => ({ id: d.id, title: pick(d.direction_translations, locale)?.title ?? "" }));
}
