import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExamEditor, type ExamValue } from "@/features/admin/assessment-components";
import { pick } from "@/features/learn/queries";
import { requireAdminPage } from "@/lib/auth/guards";
import { getDictionary } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Exam" };

export default async function AdminExamPage({ params }: PageProps<"/admin/exams/[id]">) {
  const [{ id }] = await Promise.all([params, requireAdminPage()]);
  const t = await getDictionary();
  const supabase = await createClient();
  const [{ data: directions }, { data: banks }] = await Promise.all([
    supabase
      .from("directions")
      .select(
        "id, position, direction_translations(locale, title), modules(id, position, module_translations(locale, title))",
      )
      .order("position"),
    supabase.from("question_banks").select("id, title").order("title"),
  ]);

  let initial: ExamValue;
  if (id === "new") {
    initial = {
      slug: "",
      kind: "topic",
      directionId: null,
      moduleId: null,
      questionCount: 10,
      passThreshold: 70,
      shuffle: true,
      xp: null,
      status: "draft",
      bankIds: [],
      tasks: [],
      title: { en: "", ka: "" },
      description: { en: "", ka: "" },
    };
  } else {
    if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
    const { data: exam } = await supabase
      .from("exams")
      .select(
        "*, exam_translations(locale, title, description), exam_banks(bank_id), exam_tasks(position, exercises(slug))",
      )
      .eq("id", id)
      .maybeSingle();
    if (!exam) notFound();
    const tr = (l: string) => exam.exam_translations.find((x) => x.locale === l);
    initial = {
      id: exam.id,
      slug: exam.slug,
      kind: exam.kind,
      directionId: exam.direction_id,
      moduleId: exam.module_id,
      questionCount: exam.question_count,
      passThreshold: Number(exam.pass_threshold),
      shuffle: exam.shuffle_answers,
      xp: exam.xp_reward,
      status: exam.status,
      bankIds: exam.exam_banks.map((b) => b.bank_id),
      tasks: [...exam.exam_tasks]
        .sort((a, b) => a.position - b.position)
        .flatMap((x) => (x.exercises ? [x.exercises.slug] : [])),
      title: { en: tr("en")?.title ?? "", ka: tr("ka")?.title ?? "" },
      description: { en: tr("en")?.description ?? "", ka: tr("ka")?.description ?? "" },
    };
  }

  return (
    <main id="main" className="px-4 py-8 sm:px-8">
      <Link href="/admin/exams" className="text-sm text-subtle hover:text-fg">
        {t.admin.exams.title}
      </Link>
      <h1 className="mt-2 mb-6 text-2xl font-semibold tracking-[-0.01em]">
        {initial.title.en || t.admin.exams.new}
      </h1>
      <ExamEditor
        initial={initial}
        banks={banks ?? []}
        directions={(directions ?? []).map((d) => ({
          id: d.id,
          title: pick(d.direction_translations, "en")?.title ?? "",
          modules: [...d.modules]
            .sort((a, b) => a.position - b.position)
            .map((m) => ({ id: m.id, title: pick(m.module_translations, "en")?.title ?? "" })),
        }))}
      />
    </main>
  );
}
