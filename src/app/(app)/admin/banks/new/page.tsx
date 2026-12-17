import type { Metadata } from "next";
import { NewBankForm } from "@/features/admin/assessment-components";
import { pick } from "@/features/learn/queries";
import { requireAdminPage } from "@/lib/auth/guards";
import { getDictionary } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "New question bank" };

export default async function NewBankPage({ searchParams }: PageProps<"/admin/banks/new">) {
  const [query] = await Promise.all([searchParams, requireAdminPage()]);
  const t = await getDictionary();
  const supabase = await createClient();
  const { data: lessons } = await supabase
    .from("lessons")
    .select("id, slug, lesson_translations(locale, title)")
    .order("slug");
  const lessonId =
    typeof query.lesson === "string" && /^[0-9a-f-]{36}$/.test(query.lesson) ? query.lesson : null;
  return (
    <main id="main" className="px-4 py-8 sm:px-8">
      <h1 className="mb-6 text-2xl font-semibold tracking-[-0.01em]">{t.admin.banks.new}</h1>
      <NewBankForm
        lessonId={lessonId}
        lessons={(lessons ?? []).map((l) => ({
          id: l.id,
          label: pick(l.lesson_translations, "en")?.title ?? l.slug,
        }))}
      />
    </main>
  );
}
