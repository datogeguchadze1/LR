import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { EmptyState } from "@/components/ui/feedback";
import { pick } from "@/features/learn/queries";
import { requireAdminPage } from "@/lib/auth/guards";
import { format } from "@/lib/i18n/format";
import { getDictionary } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Question banks" };

export default async function AdminBanksPage() {
  await requireAdminPage();
  const t = await getDictionary();
  const b = t.admin.banks;
  const supabase = await createClient();
  const { data } = await supabase
    .from("question_banks")
    .select("id, slug, title, questions(id), lessons(slug, lesson_translations(locale, title))")
    .order("created_at", { ascending: false });
  return (
    <main id="main" className="max-w-5xl px-4 py-8 sm:px-8">
      <h1 className="text-2xl font-semibold tracking-[-0.01em]">{b.title}</h1>
      <p className="mt-1 text-muted">{b.lead}</p>
      <Link
        href="/admin/banks/new"
        className="mt-6 inline-flex h-9 items-center gap-1.5 rounded-md bg-accent px-4 text-sm font-medium text-accent-fg hover:bg-accent-hover"
      >
        <Plus className="size-4" aria-hidden />
        {b.new}
      </Link>
      {!data?.length ? (
        <EmptyState className="mt-6" title={b.empty} />
      ) : (
        <ul className="mt-6 divide-y divide-border rounded-lg border border-border">
          {data.map((bank) => (
            <li key={bank.id}>
              <Link
                href={`/admin/banks/${bank.id}`}
                className="flex items-center gap-3 px-4 py-3 hover:bg-surface"
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{bank.title}</span>
                  <span className="text-xs text-subtle">
                    {bank.lessons
                      ? `${b.lessonBank}: ${pick(bank.lessons.lesson_translations, "en")?.title ?? bank.lessons.slug}`
                      : bank.slug}
                  </span>
                </span>
                <span className="text-sm text-subtle">
                  {format(b.questions, { count: bank.questions.length })}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
