"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { AuthError, requireAdmin } from "@/lib/auth/guards";
import type { Json } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

/** Question banks, questions, exams and XP configuration (admin only; RLS enforces it too). */

type J = NonNullable<Json>;
export type AssessmentResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string };
const uuid = z.uuid();
const slug = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  .max(80);
const pair = (max: number) =>
  z.object({ en: z.string().trim().min(1).max(max), ka: z.string().trim().max(max) });

function fail(error: unknown): { ok: false; error: string } {
  if (error instanceof AuthError) return { ok: false, error: error.code };
  if (error instanceof z.ZodError) return { ok: false, error: `invalid: ${error.issues[0]?.path.join(".")}` };
  const message = error instanceof Error ? error.message : String(error);
  return { ok: false, error: /duplicate key|23505/.test(message) ? "slug-taken" : message };
}

async function check<T>(p: PromiseLike<{ data: T; error: { message: string } | null }>) {
  const { data, error } = await p;
  if (error) throw new Error(error.message);
  return data;
}

function refresh() {
  revalidatePath("/admin", "layout");
  revalidatePath("/exams", "layout");
  revalidatePath("/learn", "layout");
}

export async function createBank(input: {
  title: string;
  slug: string;
  lessonId: string | null;
}): Promise<AssessmentResult<{ id: string }>> {
  try {
    await requireAdmin();
    const data = z
      .object({ title: z.string().trim().min(1).max(200), slug, lessonId: uuid.nullable() })
      .parse(input);
    const supabase = await createClient();
    const row = await check(
      supabase
        .from("question_banks")
        .insert({ title: data.title, slug: data.slug, lesson_id: data.lessonId })
        .select("id")
        .single(),
    );
    refresh();
    return { ok: true, data: { id: row!.id } };
  } catch (error) {
    return fail(error);
  }
}

const questionInput = z.object({
  id: uuid.optional(),
  bankId: uuid,
  key: slug,
  type: z.enum(["single_choice", "multiple_choice", "true_false", "predict_output", "fill_blanks"]),
  difficulty: z.enum(["beginner", "intermediate", "advanced", "expert"]),
  status: z.enum(["draft", "published", "archived"]),
  prompt: pair(2000),
  code: z.string().max(10_000),
  options: z.object({ en: z.array(z.string().max(500)).max(12), ka: z.array(z.string().max(500)).max(12) }),
  correct: z.union([
    z.object({ correct: z.array(z.number().int().min(0).max(11)).min(1) }),
    z.object({ output: z.string().min(1).max(10_000) }),
    z.object({ blanks: z.array(z.array(z.string().max(200)).min(1)).min(1) }),
  ]),
  explanation: pair(3000),
});
export type QuestionInput = z.input<typeof questionInput>;

export async function saveQuestion(raw: QuestionInput): Promise<AssessmentResult<{ id: string }>> {
  try {
    await requireAdmin();
    const q = questionInput.parse(raw);
    if (["single_choice", "multiple_choice", "true_false"].includes(q.type)) {
      if (!("correct" in q.correct)) return { ok: false, error: "choose-correct-options" };
      if (q.correct.correct.some((i) => i >= q.options.en.length))
        return { ok: false, error: "correct-out-of-range" };
      if (q.type !== "multiple_choice" && q.correct.correct.length !== 1)
        return { ok: false, error: "exactly-one-correct" };
    }
    const supabase = await createClient();
    let id = q.id;
    const row = { bank_id: q.bankId, key: q.key, type: q.type, difficulty: q.difficulty, status: q.status };
    if (id) await check(supabase.from("questions").update(row).eq("id", id));
    else {
      const { count } = await supabase
        .from("questions")
        .select("id", { count: "exact", head: true })
        .eq("bank_id", q.bankId);
      id = (await check(
        supabase
          .from("questions")
          .insert({ ...row, position: count ?? 0 })
          .select("id")
          .single(),
      ))!.id;
    }
    await check(
      supabase.from("question_translations").upsert(
        (["en", "ka"] as const)
          .filter((l) => q.prompt[l])
          .map((l) => ({
            question_id: id!,
            locale: l,
            prompt: q.prompt[l],
            code: q.code || null,
            options: (q.options[l].length ? q.options[l] : q.options.en) as unknown as J,
          })),
      ),
    );
    await check(
      supabase
        .from("question_answer_keys")
        .upsert({ question_id: id, correct: q.correct as J, explanation: q.explanation as unknown as J }),
    );
    refresh();
    return { ok: true, data: { id: id! } };
  } catch (error) {
    return fail(error);
  }
}

export async function deleteQuestion(id: string): Promise<AssessmentResult> {
  try {
    await requireAdmin();
    const supabase = await createClient();
    await check(supabase.from("questions").delete().eq("id", uuid.parse(id)));
    refresh();
    return { ok: true, data: undefined };
  } catch (error) {
    return fail(error);
  }
}

const examInput = z.object({
  id: uuid.optional(),
  slug,
  kind: z.enum(["quick_quiz", "topic", "practical", "final"]),
  directionId: uuid.nullable(),
  moduleId: uuid.nullable(),
  questionCount: z.number().int().min(1).max(200),
  passThreshold: z.number().min(0).max(100),
  shuffle: z.boolean(),
  xp: z.number().int().min(0).max(5000).nullable(),
  status: z.enum(["draft", "published", "archived"]),
  bankIds: z.array(uuid).max(50),
  tasks: z.array(slug).max(30),
  title: pair(200),
  description: z.object({ en: z.string().max(2000), ka: z.string().max(2000) }),
});
export type ExamInput = z.input<typeof examInput>;

export async function saveExam(raw: ExamInput): Promise<AssessmentResult<{ id: string }>> {
  try {
    await requireAdmin();
    const e = examInput.parse(raw);
    if (e.kind === "practical" && !e.tasks.length) return { ok: false, error: "practical-needs-tasks" };
    if (e.kind !== "practical" && !e.bankIds.length) return { ok: false, error: "needs-question-bank" };
    const supabase = await createClient();
    const row = {
      slug: e.slug,
      kind: e.kind,
      direction_id: e.directionId,
      module_id: e.moduleId,
      question_count: e.questionCount,
      pass_threshold: e.passThreshold,
      shuffle_answers: e.shuffle,
      xp_reward: e.xp,
      status: e.status,
    };
    let id = e.id;
    if (id) await check(supabase.from("exams").update(row).eq("id", id));
    else id = (await check(supabase.from("exams").insert(row).select("id").single()))!.id;

    await check(
      supabase
        .from("exam_translations")
        .upsert(
          (["en", "ka"] as const)
            .filter((l) => e.title[l])
            .map((l) => ({ exam_id: id!, locale: l, title: e.title[l], description: e.description[l] })),
        ),
    );
    await check(supabase.from("exam_banks").delete().eq("exam_id", id));
    if (e.bankIds.length)
      await check(
        supabase.from("exam_banks").insert(e.bankIds.map((bank_id) => ({ exam_id: id!, bank_id }))),
      );
    await check(supabase.from("exam_tasks").delete().eq("exam_id", id));
    if (e.tasks.length) {
      const { data: exercises } = await supabase.from("exercises").select("id, slug").in("slug", e.tasks);
      const missing = e.tasks.filter((s) => !exercises?.some((x) => x.slug === s));
      if (missing.length) return { ok: false, error: `unknown exercises: ${missing.join(", ")}` };
      await check(
        supabase
          .from("exam_tasks")
          .insert(
            e.tasks.map((s, position) => ({
              exam_id: id!,
              exercise_id: exercises!.find((x) => x.slug === s)!.id,
              position,
            })),
          ),
      );
    }
    refresh();
    return { ok: true, data: { id: id! } };
  } catch (error) {
    return fail(error);
  }
}

const numberMap = (keys: readonly string[]) =>
  z.object(Object.fromEntries(keys.map((k) => [k, z.number().min(0).max(10_000)])));
const xpInput = z.object({
  rules: z.object({
    exercise: numberMap(["beginner", "intermediate", "advanced", "expert"]),
    typeMultiplier: numberMap([
      "coding",
      "multiple_choice",
      "fill_blanks",
      "predict_output",
      "debugging",
      "refactoring",
      "challenge",
      "real_world",
    ]),
    allTestsBonusPercent: z.number().min(0).max(500),
    exam: numberMap(["quick_quiz", "topic", "practical", "final"]),
    examPerfectBonusPercent: z.number().min(0).max(500),
    lesson: z.number().min(0).max(10_000),
    project: numberMap(["guided", "independent", "capstone"]),
  }),
  levels: z
    .array(z.number().int().min(0))
    .min(1)
    .max(100)
    .refine((l) => l[0] === 0 && l.every((v, i) => i === 0 || v > l[i - 1]), "levels"),
  defaultPass: z.number().min(0).max(100),
  knowledgeCheckPass: z.number().min(0).max(100),
});
export type XpInput = z.input<typeof xpInput>;

/** Changes reward rules for future awards only. Individual balances are never edited. */
export async function saveXpConfig(raw: XpInput): Promise<AssessmentResult> {
  try {
    await requireAdmin();
    const c = xpInput.parse(raw);
    const supabase = await createClient();
    await check(
      supabase.from("app_config").upsert([
        { key: "xp_rules", value: c.rules as J, student_visible: true },
        { key: "xp_levels", value: c.levels as J, student_visible: true },
        { key: "default_pass_threshold", value: c.defaultPass as J, student_visible: true },
        { key: "knowledge_check_threshold", value: c.knowledgeCheckPass as J, student_visible: true },
      ]),
    );
    revalidatePath("/admin/xp");
    revalidatePath("/dashboard");
    return { ok: true, data: undefined };
  } catch (error) {
    return fail(error);
  }
}
