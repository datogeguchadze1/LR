import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/feedback";
import { LessonEditor, type LessonEditorData, type LocaleContent } from "@/features/admin/lesson-editor";
import type { LessonDraft } from "@/features/admin/content-actions";
import { document as documentSchema } from "@/features/content/blocks";
import { pick } from "@/features/learn/queries";
import { requireAdminPage } from "@/lib/auth/guards";
import { format } from "@/lib/i18n/format";
import { getDictionary } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Edit lesson" };

function toDraft(value: unknown): LessonDraft | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const body = documentSchema.safeParse(v.body);
  return {
    title: String(v.title ?? ""),
    summary: String(v.summary ?? ""),
    objectives: Array.isArray(v.objectives) ? v.objectives.map(String) : [],
    body: body.success ? body.data : { blocks: [] },
    versionNotes: String(v.versionNotes ?? ""),
  };
}

export default async function AdminLessonPage({ params }: PageProps<"/admin/lessons/[id]">) {
  const [{ id }] = await Promise.all([params, requireAdminPage()]);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const t = await getDictionary();
  const supabase = await createClient();
  const { data: lesson } = await supabase
    .from("lessons")
    .select(
      `id, slug, status, content_version, difficulty, estimated_minutes, completion_rule,
       lesson_translations(locale, title, summary, objectives, body, version_info, status),
       lesson_references(title, url, source, position),
       topics(modules(directions(slug)))`,
    )
    .eq("id", id)
    .maybeSingle();
  if (!lesson) notFound();

  const [
    { data: drafts },
    { data: prereqs },
    { data: related },
    { data: exercises },
    { data: bank },
    { data: versions },
  ] = await Promise.all([
    supabase
      .from("content_drafts")
      .select("locale, data, updated_at")
      .eq("entity_type", "lesson")
      .eq("entity_id", id),
    supabase
      .from("lesson_prerequisites")
      .select("lessons!lesson_prerequisites_prerequisite_id_fkey(slug)")
      .eq("lesson_id", id),
    supabase
      .from("lesson_related")
      .select("lessons!lesson_related_related_id_fkey(slug)")
      .eq("lesson_id", id),
    supabase
      .from("exercises")
      .select("id, slug, type, status, position, exercise_translations(locale, title)")
      .eq("lesson_id", id)
      .order("position"),
    supabase.from("question_banks").select("id, questions(id)").eq("lesson_id", id).maybeSingle(),
    supabase
      .from("content_versions")
      .select("id, locale, version, created_at, note")
      .eq("entity_type", "lesson")
      .eq("entity_id", id)
      .order("version", { ascending: false })
      .limit(100),
  ]);

  const versionInfo = (pick(lesson.lesson_translations, "en")?.version_info ?? {}) as Record<string, unknown>;
  const content = (locale: "en" | "ka"): LocaleContent => {
    const draft = drafts?.find((d) => d.locale === locale);
    const published = lesson.lesson_translations.find((tr) => tr.locale === locale);
    return {
      draft: draft ? toDraft(draft.data) : null,
      draftSavedAt: draft?.updated_at ?? null,
      published: published
        ? toDraft({
            ...published,
            versionNotes: (published.version_info as Record<string, unknown> | null)?.notes ?? "",
          })
        : null,
    };
  };

  const data: LessonEditorData = {
    id: lesson.id,
    slug: lesson.slug,
    directionSlug: lesson.topics?.modules?.directions?.slug ?? null,
    status: lesson.status,
    contentVersion: lesson.content_version,
    difficulty: lesson.difficulty,
    minutes: lesson.estimated_minutes,
    completion: (lesson.completion_rule ?? {}) as LessonEditorData["completion"],
    prerequisites: (prereqs ?? []).flatMap((p) => (p.lessons ? [p.lessons.slug] : [])),
    related: (related ?? []).flatMap((p) => (p.lessons ? [p.lessons.slug] : [])),
    version: {
      ecmascript: String(versionInfo.ecmascript ?? ""),
      node: String(versionInfo.node ?? ""),
      browsers: String(versionInfo.browsers ?? ""),
      deprecated: Array.isArray(versionInfo.deprecated) ? versionInfo.deprecated.map(String) : [],
    },
    references: [...lesson.lesson_references]
      .sort((a, b) => a.position - b.position)
      .map(({ title, url, source }) => ({ title, url, source })),
    exercises: (exercises ?? []).map((e) => ({
      id: e.id,
      slug: e.slug,
      type: e.type,
      status: e.status,
      title: pick(e.exercise_translations, "en")?.title ?? e.slug,
    })),
    knowledgeCheck: { bankId: bank?.id ?? null, questionCount: bank?.questions.length ?? 0 },
    versions: (versions ?? []).map((v) => ({
      id: v.id,
      locale: v.locale,
      version: v.version,
      createdAt: v.created_at,
      note: v.note,
    })),
    content: { en: content("en"), ka: content("ka") },
  };
  const title = data.content.en.draft?.title || data.content.en.published?.title || lesson.slug;

  return (
    <main id="main" className="px-4 py-8 sm:px-8">
      <Link href="/admin/curriculum" className="text-sm text-subtle hover:text-fg">
        {t.admin.curriculum.title}
      </Link>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-[-0.01em]">{title}</h1>
        <Badge tone={lesson.status === "published" ? "success" : "warning"}>
          {lesson.status === "published" ? t.admin.curriculum.published : t.admin.curriculum.draft}
        </Badge>
        <span className="text-sm text-subtle">
          {format(t.admin.lesson.publishedVersion, { version: lesson.content_version })}
        </span>
        {data.directionSlug && lesson.status === "published" ? (
          <Link
            href={`/learn/${data.directionSlug}/${lesson.slug}`}
            className="text-sm text-accent hover:underline"
          >
            /learn/{data.directionSlug}/{lesson.slug}
          </Link>
        ) : null}
      </div>
      <div className="mt-6">
        <LessonEditor data={data} />
      </div>
    </main>
  );
}
