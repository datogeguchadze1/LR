"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { markdownToDocument } from "@/features/content/markdown";
import { AuthError, requireAdmin } from "@/lib/auth/guards";
import type { Json } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

type J = NonNullable<Json>;
export type ExerciseResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string };

const slug = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  .max(80);
const localeText = z.object({
  title: z.string().trim().min(1).max(160),
  objective: z.string().max(500),
  prompt: z.string().min(1).max(50_000),
  requirements: z.array(z.string().max(500)).max(20),
  starter: z.string().max(50_000),
  options: z.array(z.string().max(2000)).max(20),
  hints: z.array(z.string().max(1000)).max(10),
  solution: z.string().max(50_000),
  explanation: z.string().min(1).max(50_000),
});

const exerciseInput = z.object({
  id: z.uuid().optional(),
  lessonId: z.uuid().nullable(),
  slug,
  type: z.enum([
    "coding",
    "multiple_choice",
    "fill_blanks",
    "debugging",
    "predict_output",
    "refactoring",
    "challenge",
    "real_world",
  ]),
  difficulty: z.enum(["beginner", "intermediate", "advanced", "expert"]),
  runtime: z.enum(["browser", "dom", "typescript", "react", "python", "csharp", "sql"]),
  xp: z.number().int().min(0).max(1000).nullable(),
  status: z.enum(["draft", "published", "archived"]),
  answer: z.record(z.string(), z.unknown()).nullable(),
  tests: z
    .array(
      z.object({
        key: slug,
        name: z.string().trim().min(1).max(200),
        kind: z.enum(["unit", "static", "types"]),
        code: z.string().min(1).max(20_000),
        mandatory: z.boolean(),
      }),
    )
    .max(50),
  en: localeText,
  ka: localeText,
});
export type ExerciseInput = z.input<typeof exerciseInput>;

const DETERMINISTIC = ["multiple_choice", "fill_blanks", "predict_output"];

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

export async function saveExercise(raw: ExerciseInput): Promise<ExerciseResult<{ id: string }>> {
  try {
    await requireAdmin();
    const input = exerciseInput.parse(raw);
    if (DETERMINISTIC.includes(input.type) && !input.answer) return { ok: false, error: "answer-required" };
    if (!DETERMINISTIC.includes(input.type) && !input.tests.some((t) => t.mandatory)) {
      return { ok: false, error: "mandatory-test-required" };
    }
    if (new Set(input.tests.map((t) => t.key)).size !== input.tests.length)
      return { ok: false, error: "duplicate-test-key" };
    // Validate Markdown before writing anything.
    const docs = {
      en: {
        prompt: markdownToDocument(input.en.prompt),
        explanation: markdownToDocument(input.en.explanation),
      },
      ka: {
        prompt: markdownToDocument(input.ka.prompt),
        explanation: markdownToDocument(input.ka.explanation),
      },
    };

    const supabase = await createClient();
    const row = {
      lesson_id: input.lessonId,
      slug: input.slug,
      type: input.type,
      difficulty: input.difficulty,
      runtime: input.runtime,
      xp_reward: input.xp,
      status: input.status,
    };
    let id = input.id;
    if (id) await check(supabase.from("exercises").update(row).eq("id", id));
    else {
      const { count } = input.lessonId
        ? await supabase
            .from("exercises")
            .select("id", { count: "exact", head: true })
            .eq("lesson_id", input.lessonId)
        : { count: 0 };
      const created = await check(
        supabase
          .from("exercises")
          .insert({ ...row, position: count ?? 0 })
          .select("id")
          .single(),
      );
      id = created!.id;
    }

    await check(
      supabase.from("exercise_translations").upsert(
        (["en", "ka"] as const).map((locale) => ({
          exercise_id: id!,
          locale,
          title: input[locale].title,
          objective: input[locale].objective,
          prompt: docs[locale].prompt as unknown as J,
          requirements: input[locale].requirements.filter((r) => r.trim()),
          starter_code: input[locale].starter,
          options: input[locale].options as unknown as J,
          hints: input[locale].hints.filter((h) => h.trim()),
        })),
      ),
    );
    await check(
      supabase.from("exercise_solutions").upsert(
        (["en", "ka"] as const).map((locale) => ({
          exercise_id: id!,
          locale,
          solution_code: input[locale].solution,
          explanation: docs[locale].explanation as unknown as J,
        })),
      ),
    );

    // Tests: replace the set, keyed by test key.
    await check(supabase.from("exercise_tests").delete().eq("exercise_id", id));
    if (input.tests.length) {
      await check(
        supabase
          .from("exercise_tests")
          .insert(input.tests.map((t, position) => ({ ...t, exercise_id: id!, position }))),
      );
    }
    if (input.answer) {
      await check(
        supabase.from("exercise_answer_keys").upsert({ exercise_id: id, answer: input.answer as J }),
      );
    } else {
      await supabase.from("exercise_answer_keys").delete().eq("exercise_id", id);
    }
    revalidatePath("/admin", "layout");
    revalidatePath("/learn", "layout");
    return { ok: true, data: { id: id! } };
  } catch (error) {
    return fail(error);
  }
}

export async function deleteExercise(id: string): Promise<ExerciseResult> {
  try {
    await requireAdmin();
    const supabase = await createClient();
    await check(supabase.from("exercises").delete().eq("id", z.uuid().parse(id)));
    revalidatePath("/admin", "layout");
    return { ok: true, data: undefined };
  } catch (error) {
    return fail(error);
  }
}
