import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BankEditor, type QuestionValue } from "@/features/admin/assessment-components";
import { requireAdminPage } from "@/lib/auth/guards";
import { getDictionary } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Question bank" };

export default async function BankPage({ params }: PageProps<"/admin/banks/[id]">) {
  const [{ id }] = await Promise.all([params, requireAdminPage()]);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const t = await getDictionary();
  const supabase = await createClient();
  const { data: bank } = await supabase
    .from("question_banks")
    .select(
      "id, title, questions(id, key, type, difficulty, status, position, question_translations(locale, prompt, code, options), question_answer_keys(correct, explanation))",
    )
    .eq("id", id)
    .maybeSingle();
  if (!bank) notFound();

  const questions: QuestionValue[] = [...bank.questions]
    .sort((a, b) => a.position - b.position)
    .map((q) => {
      const tr = (l: string) => q.question_translations.find((x) => x.locale === l);
      const key = Array.isArray(q.question_answer_keys) ? q.question_answer_keys[0] : q.question_answer_keys;
      const explanation = (key?.explanation ?? {}) as { en?: string; ka?: string };
      return {
        id: q.id,
        bankId: bank.id,
        key: q.key ?? q.id.slice(0, 8),
        type: q.type,
        difficulty: q.difficulty,
        status: q.status,
        prompt: { en: tr("en")?.prompt ?? "", ka: tr("ka")?.prompt ?? "" },
        code: tr("en")?.code ?? "",
        options: {
          en: Array.isArray(tr("en")?.options) ? (tr("en")!.options as string[]) : [],
          ka: Array.isArray(tr("ka")?.options) ? (tr("ka")!.options as string[]) : [],
        },
        correct: (key?.correct ?? {}) as QuestionValue["correct"],
        explanation: { en: explanation.en ?? "", ka: explanation.ka ?? "" },
      };
    });

  return (
    <main id="main" className="px-4 py-8 sm:px-8">
      <Link href="/admin/banks" className="text-sm text-subtle hover:text-fg">
        {t.admin.banks.title}
      </Link>
      <h1 className="mt-2 mb-6 text-2xl font-semibold tracking-[-0.01em]">{bank.title}</h1>
      <BankEditor bankId={bank.id} questions={questions} />
    </main>
  );
}
