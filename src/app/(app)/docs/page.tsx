import type { Metadata } from "next";
import { DocsIndex, type DocEntry } from "@/features/learn/docs-index";
import { pick } from "@/features/learn/queries";
import { requireUserPage } from "@/lib/auth/guards";
import { getDictionary, getLocale } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Documentation" };

export default async function DocsPage() {
  const [, locale] = await Promise.all([requireUserPage(), getLocale()]);
  const t = await getDictionary(locale);
  const supabase = await createClient();
  // RLS returns only published lessons inside published topics, modules and directions.
  const { data } = await supabase.from("lessons").select(
    `slug, position, difficulty, lesson_translations(locale, title, summary),
       topics!inner(position, topic_translations(locale, title),
         modules!inner(position, module_translations(locale, title),
           directions!inner(slug, kind, position, direction_translations(locale, title))))`,
  );
  const rows = [...(data ?? [])].sort((a, b) => {
    const da = a.topics.modules.directions;
    const db = b.topics.modules.directions;
    return (
      (da.kind === db.kind ? 0 : da.kind === "core" ? -1 : 1) ||
      da.position - db.position ||
      a.topics.modules.position - b.topics.modules.position ||
      a.topics.position - b.topics.position ||
      a.position - b.position
    );
  });
  const entries: DocEntry[] = rows.map((l) => ({
    slug: l.slug,
    title: pick(l.lesson_translations, locale)?.title ?? l.slug,
    summary: pick(l.lesson_translations, locale)?.summary ?? "",
    difficulty: l.difficulty,
    directionSlug: l.topics.modules.directions.slug,
    directionTitle: pick(l.topics.modules.directions.direction_translations, locale)?.title ?? "",
    moduleTitle: pick(l.topics.modules.module_translations, locale)?.title ?? "",
    topicTitle: pick(l.topics.topic_translations, locale)?.title ?? "",
  }));

  return (
    <main id="main" className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-[-0.01em]">{t.docs.title}</h1>
      <p className="mt-2 max-w-3xl text-muted">{t.docs.lead}</p>
      <DocsIndex entries={entries} />
    </main>
  );
}
