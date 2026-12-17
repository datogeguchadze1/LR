"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/guards";
import { getLocale } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";

const uuid = z.uuid();

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

async function call<T>(fn: string, args: Record<string, unknown>): Promise<ActionResult<T>> {
  try {
    await requireUser();
  } catch {
    return { ok: false, error: "unauthenticated" };
  }
  const supabase = await createClient();
  const { data, error } = await supabase.rpc(fn as never, args as never);
  if (error) return { ok: false, error: error.message };
  return { ok: true, data: data as T };
}

export async function recordLessonVisit(lessonId: string): Promise<void> {
  if (!uuid.safeParse(lessonId).success) return;
  await call("record_lesson_visit", { p_lesson: lessonId });
}

export async function markLessonRead(lessonId: string, path: string): Promise<ActionResult<boolean>> {
  if (!uuid.safeParse(lessonId).success) return { ok: false, error: "invalid" };
  const result = await call<boolean>("mark_lesson_read", { p_lesson: lessonId });
  if (result.ok) revalidatePath(path);
  return result;
}

const answerSchema = z.union([
  z.object({ selected: z.array(z.number().int().min(0).max(50)).max(50) }),
  z.object({ output: z.string().max(10_000) }),
  z.object({ blanks: z.array(z.string().max(500)).max(50) }),
]);

export type KnowledgeCheckResult = {
  score: number;
  passed: boolean;
  threshold: number;
  lessonCompleted: boolean;
  results: { questionId: string; correct: boolean; key: unknown; explanation: string }[];
};

export async function submitKnowledgeCheck(
  lessonId: string,
  answers: Record<string, unknown>,
  path: string,
): Promise<ActionResult<KnowledgeCheckResult>> {
  const parsed = z.record(uuid, answerSchema).safeParse(answers);
  if (!uuid.safeParse(lessonId).success || !parsed.success) return { ok: false, error: "invalid" };
  const result = await call<KnowledgeCheckResult>("submit_knowledge_check", {
    p_lesson: lessonId,
    p_answers: parsed.data,
    p_locale: await getLocale(),
  });
  if (result.ok) revalidatePath(path);
  return result;
}

export type ExerciseResult = {
  passed: boolean;
  correct?: boolean;
  xpAwarded: number;
  solutionRevealed: boolean;
  status: string;
};

export async function submitExerciseAnswer(
  exerciseId: string,
  answer: unknown,
  path: string,
): Promise<ActionResult<ExerciseResult>> {
  const parsed = answerSchema.safeParse(answer);
  if (!uuid.safeParse(exerciseId).success || !parsed.success) return { ok: false, error: "invalid" };
  const result = await call<ExerciseResult>("submit_exercise_answer", {
    p_exercise: exerciseId,
    p_answer: parsed.data,
  });
  if (result.ok) revalidatePath(path);
  return result;
}

const testResults = z.object({
  tests: z
    .array(
      z.object({
        id: uuid,
        passed: z.boolean(),
        message: z.string().max(2000).optional(),
      }),
    )
    .max(100),
});

export async function recordExerciseRun(
  exerciseId: string,
  results: z.infer<typeof testResults>,
  path: string,
): Promise<ActionResult<ExerciseResult>> {
  const parsed = testResults.safeParse(results);
  if (!uuid.safeParse(exerciseId).success || !parsed.success) return { ok: false, error: "invalid" };
  const result = await call<ExerciseResult>("record_exercise_run", {
    p_exercise: exerciseId,
    p_results: parsed.data,
  });
  if (result.ok) revalidatePath(path);
  return result;
}

export type Solution = { solutionCode: string; explanation: unknown; answerKey: unknown };

export async function revealSolution(exerciseId: string): Promise<ActionResult<Solution>> {
  if (!uuid.safeParse(exerciseId).success) return { ok: false, error: "invalid" };
  return call<Solution>("reveal_solution", { p_exercise: exerciseId, p_locale: await getLocale() });
}
