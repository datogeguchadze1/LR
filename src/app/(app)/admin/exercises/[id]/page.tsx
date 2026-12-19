import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExerciseBuilder, type ExerciseFormValue } from "@/features/admin/exercise-builder";
import { document as documentSchema } from "@/features/content/blocks";
import { documentToMarkdown } from "@/features/content/to-markdown";
import { requireAdminPage } from "@/lib/auth/guards";
import { getDictionary } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Exercise" };

const emptyLocale = {
  title: "",
  objective: "",
  prompt: "",
  requirements: [],
  starter: "",
  options: [],
  hints: [],
  solution: "",
  explanation: "",
};

function md(value: unknown): string {
  const parsed = documentSchema.safeParse(value);
  return parsed.success ? documentToMarkdown(parsed.data).trim() : "";
}

/** /admin/exercises/new?lesson=<id> creates; /admin/exercises/<id> edits. */
export default async function AdminExercisePage({
  params,
  searchParams,
}: PageProps<"/admin/exercises/[id]">) {
  const [{ id }, query] = await Promise.all([params, searchParams, requireAdminPage()]);
  const t = await getDictionary();
  const supabase = await createClient();

  let initial: ExerciseFormValue;
  if (id === "new") {
    const lessonId =
      typeof query.lesson === "string" && /^[0-9a-f-]{36}$/.test(query.lesson) ? query.lesson : null;
    initial = {
      lessonId,
      slug: "",
      type: "coding",
      difficulty: "beginner",
      runtime: "browser",
      xp: null,
      status: "draft",
      answer: null,
      tests: [],
      en: emptyLocale,
      ka: emptyLocale,
    };
  } else {
    if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
    const { data: ex } = await supabase
      .from("exercises")
      .select(
        `id, lesson_id, slug, type, difficulty, runtime, xp_reward, status,
         exercise_translations(locale, title, objective, prompt, requirements, starter_code, options, hints),
         exercise_tests(key, name, kind, code, mandatory, position),
         exercise_answer_keys(answer),
         exercise_solutions(locale, solution_code, explanation)`,
      )
      .eq("id", id)
      .maybeSingle();
    if (!ex) notFound();
    const locale = (l: "en" | "ka") => {
      const tr = ex.exercise_translations.find((x) => x.locale === l);
      const sol = ex.exercise_solutions.find((x) => x.locale === l);
      return {
        title: tr?.title ?? "",
        objective: tr?.objective ?? "",
        prompt: md(tr?.prompt),
        requirements: tr?.requirements ?? [],
        starter: tr?.starter_code ?? "",
        options: Array.isArray(tr?.options) ? (tr.options as string[]) : [],
        hints: tr?.hints ?? [],
        solution: sol?.solution_code ?? "",
        explanation: md(sol?.explanation),
      };
    };
    const answerRow = Array.isArray(ex.exercise_answer_keys)
      ? ex.exercise_answer_keys[0]
      : ex.exercise_answer_keys;
    initial = {
      id: ex.id,
      lessonId: ex.lesson_id,
      slug: ex.slug,
      type: ex.type,
      difficulty: ex.difficulty,
      runtime: ex.runtime as "browser" | "dom" | "typescript" | "react",
      xp: ex.xp_reward,
      status: ex.status,
      answer: (answerRow?.answer ?? null) as ExerciseFormValue["answer"],
      tests: [...ex.exercise_tests]
        .sort((a, b) => a.position - b.position)
        .map((x, i) => ({
          key: x.key ?? `test-${i + 1}`,
          name: x.name,
          kind: x.kind as "unit" | "static" | "types",
          code: x.code,
          mandatory: x.mandatory,
        })),
      en: locale("en"),
      ka: locale("ka"),
    };
  }

  return (
    <main id="main" className="px-4 py-8 sm:px-8">
      <h1 className="mb-6 text-2xl font-semibold tracking-[-0.01em]">
        {id === "new" ? t.admin.exercise.new : t.admin.exercise.title}
      </h1>
      <ExerciseBuilder
        initial={initial}
        backHref={initial.lessonId ? `/admin/lessons/${initial.lessonId}` : "/admin/curriculum"}
      />
    </main>
  );
}
