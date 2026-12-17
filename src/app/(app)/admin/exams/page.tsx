import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Badge, EmptyState } from "@/components/ui/feedback";
import { pick } from "@/features/learn/queries";
import { requireAdminPage } from "@/lib/auth/guards";
import { getDictionary } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Exams" };

export default async function AdminExamsPage() {
  await requireAdminPage();
  const t = await getDictionary();
  const supabase = await createClient();
  const { data } = await supabase
    .from("exams")
    .select("id, slug, kind, status, pass_threshold, exam_translations(locale, title)")
    .order("created_at", { ascending: false });
  return (
    <main id="main" className="max-w-5xl px-4 py-8 sm:px-8">
      <h1 className="text-2xl font-semibold tracking-[-0.01em]">{t.admin.exams.title}</h1>
      <Link
        href="/admin/exams/new"
        className="mt-6 inline-flex h-9 items-center gap-1.5 rounded-md bg-accent px-4 text-sm font-medium text-accent-fg hover:bg-accent-hover"
      >
        <Plus className="size-4" aria-hidden />
        {t.admin.exams.new}
      </Link>
      {!data?.length ? (
        <EmptyState className="mt-6" title={t.admin.exams.empty} />
      ) : (
        <ul className="mt-6 divide-y divide-border rounded-lg border border-border">
          {data.map((exam) => (
            <li key={exam.id}>
              <Link
                href={`/admin/exams/${exam.id}`}
                className="flex items-center gap-3 px-4 py-3 hover:bg-surface"
              >
                <span className="min-w-0 flex-1 font-medium">
                  {pick(exam.exam_translations, "en")?.title ?? exam.slug}
                </span>
                <Badge>{t.exams.kinds[exam.kind]}</Badge>
                <span className="text-xs text-subtle">{Number(exam.pass_threshold)}%</span>
                <Badge tone={exam.status === "published" ? "success" : "warning"}>{exam.status}</Badge>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
