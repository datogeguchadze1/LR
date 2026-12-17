import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Alert } from "@/components/ui/feedback";
import { BlockRenderer } from "@/features/content/block-renderer";
import { document as documentSchema } from "@/features/content/blocks";
import { requireAdminPage } from "@/lib/auth/guards";
import { getDictionary } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Preview", robots: { index: false } };

/** Renders the current draft (or the published version) with the student-facing renderer. */
export default async function LessonPreviewPage({
  params,
  searchParams,
}: PageProps<"/admin/preview/lessons/[id]">) {
  const [{ id }, query] = await Promise.all([params, searchParams, requireAdminPage()]);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const locale = query.locale === "ka" ? "ka" : "en";
  const t = await getDictionary();
  const supabase = await createClient();
  const [{ data: draft }, { data: published }] = await Promise.all([
    supabase
      .from("content_drafts")
      .select("data")
      .eq("entity_type", "lesson")
      .eq("entity_id", id)
      .eq("locale", locale)
      .maybeSingle(),
    supabase
      .from("lesson_translations")
      .select("title, summary, body")
      .eq("lesson_id", id)
      .eq("locale", locale)
      .maybeSingle(),
  ]);
  const source = (draft?.data ?? published) as { title?: string; summary?: string; body?: unknown } | null;
  if (!source) notFound();
  const doc = documentSchema.safeParse(source.body);

  return (
    <main id="main" className="mx-auto w-full max-w-[46rem] px-4 py-10" lang={locale}>
      <Alert tone="info">{draft ? t.admin.lesson.preview : t.admin.lesson.noDraft}</Alert>
      <h1 className="mt-6 text-[2rem] leading-tight font-semibold tracking-[-0.02em]">{source.title}</h1>
      <p className="mt-3 text-lg text-muted">{source.summary}</p>
      <div className="mt-6 text-[1.0625rem] leading-[1.75] text-fg/90">
        {doc.success ? (
          <BlockRenderer doc={doc.data} />
        ) : (
          <Alert tone="danger">{doc.error.issues[0]?.message}</Alert>
        )}
      </div>
    </main>
  );
}
