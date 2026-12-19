import "server-only";
import { cache } from "react";
import { document as documentSchema, type LessonDocument } from "@/features/content/blocks";
import { pick } from "@/features/learn/queries";
import type { Locale } from "@/lib/i18n/config";
import { createClient } from "@/lib/supabase/server";

export type ExamKind = "quick_quiz" | "topic" | "practical" | "final";

export type ExamSummary = {
  id: string;
  slug: string;
  kind: ExamKind;
  title: string;
  description: string;
  directionTitle: string | null;
  questionCount: number;
  taskCount: number;
  passThreshold: number;
  attempts: number;
  bestScore: number | null;
  passed: boolean;
};

const KIND_ORDER: ExamKind[] = ["quick_quiz", "topic", "practical", "final"];

export const listExams = cache(async (locale: Locale, userId: string): Promise<ExamSummary[]> => {
  const positions = new Map<string, number>();
  const supabase = await createClient();
  const [{ data: exams }, { data: attempts }] = await Promise.all([
    supabase
      .from("exams")
      .select(
        "id, slug, kind, question_count, pass_threshold, exam_translations(locale, title, description), exam_tasks(exercise_id), directions(position, direction_translations(locale, title))",
      ),
    supabase
      .from("exam_attempts")
      .select("exam_id, score, passed, submitted_at")
      .eq("user_id", userId)
      .not("submitted_at", "is", null),
  ]);
  return (exams ?? [])
    .map((e) => {
      const mine = (attempts ?? []).filter((a) => a.exam_id === e.id);
      const t = pick(e.exam_translations, locale);
      positions.set(e.id, e.directions?.position ?? 999);
      return {
        id: e.id,
        slug: e.slug,
        kind: e.kind,
        title: t?.title ?? e.slug,
        description: t?.description ?? "",
        directionTitle: e.directions
          ? (pick(e.directions.direction_translations, locale)?.title ?? null)
          : null,
        questionCount: e.question_count,
        taskCount: e.exam_tasks.length,
        passThreshold: Number(e.pass_threshold),
        attempts: mine.length,
        bestScore: mine.length ? Math.max(...mine.map((a) => Number(a.score ?? 0))) : null,
        passed: mine.some((a) => a.passed),
      };
    })
    .sort(
      (a, b) =>
        KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) ||
        positions.get(a.id)! - positions.get(b.id)! ||
        a.title.localeCompare(b.title),
    );
});

export type AttemptSummary = {
  id: string;
  startedAt: string;
  submittedAt: string | null;
  score: number | null;
  passed: boolean | null;
};

export async function getExamDetail(slug: string, locale: Locale, userId: string) {
  const supabase = await createClient();
  const exams = await listExams(locale, userId);
  const exam = exams.find((e) => e.slug === slug);
  if (!exam) return null;
  const { data: attempts } = await supabase
    .from("exam_attempts")
    .select("id, started_at, submitted_at, score, passed")
    .eq("user_id", userId)
    .eq("exam_id", exam.id)
    .order("started_at", { ascending: false })
    .limit(50);
  return {
    exam,
    attempts: (attempts ?? []).map((a): AttemptSummary => ({
      id: a.id,
      startedAt: a.started_at,
      submittedAt: a.submitted_at,
      score: a.score === null ? null : Number(a.score),
      passed: a.passed,
    })),
  };
}

export type AttemptQuestion = {
  id: string;
  type: "single_choice" | "multiple_choice" | "true_false" | "predict_output" | "fill_blanks";
  prompt: string;
  code: string | null;
  /** Options in display order; `index` is the original index sent back to the server. */
  options: { index: number; text: string }[];
};

export type AttemptResult = {
  questionId: string;
  correct: boolean;
  key: { correct?: number[]; output?: string; blanks?: string[][] };
  given?: { selected?: number[]; output?: string };
  explanation: string;
};

export async function getAttempt(attemptId: string, locale: Locale, userId: string) {
  const supabase = await createClient();
  const { data: attempt } = await supabase
    .from("exam_attempts")
    .select("id, exam_id, question_ids, option_orders, results, score, passed, submitted_at")
    .eq("id", attemptId)
    .eq("user_id", userId)
    .maybeSingle();
  if (!attempt) return null;

  const { data: rows } = attempt.question_ids.length
    ? await supabase
        .from("questions")
        .select("id, type, question_translations(locale, prompt, code, options)")
        .in("id", attempt.question_ids)
    : { data: [] };
  const orders = (attempt.option_orders ?? {}) as Record<string, number[]>;

  const questions: AttemptQuestion[] = attempt.question_ids.flatMap((id) => {
    const q = rows?.find((r) => r.id === id);
    if (!q) return [];
    const t = pick(q.question_translations, locale);
    const options = Array.isArray(t?.options) ? (t.options as string[]) : [];
    const order = orders[id] ?? options.map((_, i) => i);
    return [
      {
        id,
        type: q.type,
        prompt: t?.prompt ?? "",
        code: t?.code ?? null,
        options: order.filter((i) => i < options.length).map((i) => ({ index: i, text: options[i] })),
      },
    ];
  });

  return {
    id: attempt.id,
    examId: attempt.exam_id,
    questions,
    submitted: attempt.submitted_at !== null,
    score: attempt.score === null ? null : Number(attempt.score),
    passed: attempt.passed,
    results: (attempt.results ?? null) as AttemptResult[] | null,
  };
}

export type PracticalTask = {
  id: string;
  slug: string;
  title: string;
  prompt: LessonDocument;
  starterCode: string;
  runtime: string;
  tests: { id: string; name: string; kind: "unit" | "static" | "types"; code: string; mandatory: boolean }[];
};

export async function getPracticalTasks(examId: string, locale: Locale): Promise<PracticalTask[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("exam_tasks")
    .select(
      "position, exercises(id, slug, runtime, exercise_translations(locale, title, prompt, starter_code), exercise_tests(id, name, kind, code, mandatory, position))",
    )
    .eq("exam_id", examId)
    .order("position");
  return (data ?? []).flatMap((row) => {
    const e = row.exercises;
    if (!e) return [];
    const t = pick(e.exercise_translations, locale);
    return [
      {
        id: e.id,
        slug: e.slug,
        title: t?.title ?? e.slug,
        prompt: documentSchema.safeParse(t?.prompt).data ?? { blocks: [] },
        starterCode: t?.starter_code ?? "",
        runtime: e.runtime,
        tests: [...e.exercise_tests]
          .sort((a, b) => a.position - b.position)
          .map((x) => ({
            id: x.id,
            name: x.name,
            kind: x.kind as "unit" | "static" | "types",
            code: x.code,
            mandatory: x.mandatory,
          })),
      },
    ];
  });
}
