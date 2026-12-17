import type { Metadata } from "next";
import { CurriculumManager, type AdminDirection } from "@/features/admin/curriculum-manager";
import { requireAdminPage } from "@/lib/auth/guards";
import { getDictionary } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Curriculum" };

type Tr = { locale: string; title: string; summary?: string };
const texts = (rows: Tr[], key: "title" | "summary") => ({
  en: rows.find((r) => r.locale === "en")?.[key] ?? "",
  ka: rows.find((r) => r.locale === "ka")?.[key] ?? "",
});
const byPos = <T extends { position: number }>(a: T, b: T) => a.position - b.position;

export default async function AdminCurriculumPage() {
  await requireAdminPage();
  const t = await getDictionary();
  const supabase = await createClient();
  // The admin's RLS policies return drafts too.
  const [{ data }, { data: drafts }, { data: prereqs }] = await Promise.all([
    supabase
      .from("directions")
      .select(
        `id, slug, kind, icon, status, position, direction_translations(locale, title, summary),
         modules(id, slug, status, position, module_translations(locale, title, summary),
           topics(id, slug, status, position, topic_translations(locale, title, summary),
             lessons(id, slug, status, position, lesson_translations(locale, title))))`,
      )
      .order("kind")
      .order("position"),
    supabase.from("content_drafts").select("entity_id, locale, data").eq("entity_type", "lesson"),
    supabase.from("direction_prerequisites").select("direction_id, prerequisite_id"),
  ]);

  const lessonTitle = (id: string, rows: Tr[]) =>
    rows.find((r) => r.locale === "en")?.title ??
    ((drafts ?? []).find((d) => d.entity_id === id && d.locale === "en")?.data as { title?: string } | null)
      ?.title ??
    id;
  const hasKa = (id: string, rows: Tr[]) =>
    rows.some((r) => r.locale === "ka") ||
    (drafts ?? []).some((d) => d.entity_id === id && d.locale === "ka");

  const directions: AdminDirection[] = (data ?? []).map((d) => ({
    id: d.id,
    slug: d.slug,
    kind: d.kind,
    icon: d.icon,
    status: d.status,
    title: texts(d.direction_translations, "title"),
    summary: texts(d.direction_translations, "summary"),
    prerequisites: (prereqs ?? []).filter((p) => p.direction_id === d.id).map((p) => p.prerequisite_id),
    modules: [...d.modules].sort(byPos).map((m) => ({
      id: m.id,
      slug: m.slug,
      status: m.status,
      title: texts(m.module_translations, "title"),
      summary: texts(m.module_translations, "summary"),
      topics: [...m.topics].sort(byPos).map((tp) => ({
        id: tp.id,
        slug: tp.slug,
        status: tp.status,
        title: texts(tp.topic_translations, "title"),
        summary: texts(tp.topic_translations, "summary"),
        lessons: [...tp.lessons].sort(byPos).map((l) => ({
          id: l.id,
          slug: l.slug,
          status: l.status,
          title: lessonTitle(l.id, l.lesson_translations),
          hasKa: hasKa(l.id, l.lesson_translations),
        })),
      })),
    })),
  }));

  return (
    <main id="main" className="max-w-5xl px-4 py-8 sm:px-8">
      <h1 className="text-2xl font-semibold tracking-[-0.01em]">{t.admin.curriculum.title}</h1>
      <p className="mt-1 max-w-3xl text-muted">{t.admin.curriculum.lead}</p>
      <div className="mt-6">
        <CurriculumManager directions={directions} />
      </div>
    </main>
  );
}
