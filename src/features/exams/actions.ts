"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth/guards";
import { getLocale } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";

const uuid = z.uuid();

export async function startExam(examId: string, slug: string): Promise<void> {
  await requireUser();
  if (!uuid.safeParse(examId).success) return;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("start_exam", { p_exam: examId });
  if (error || typeof data !== "string") throw new Error("Could not start the exam");
  redirect(`/exams/${encodeURIComponent(slug)}/attempt/${data}`);
}

const answers = z.record(
  uuid,
  z.union([
    z.object({ selected: z.array(z.number().int().min(0).max(50)).max(50) }),
    z.object({ output: z.string().max(10_000) }),
    z.object({ blanks: z.array(z.string().max(500)).max(50) }),
  ]),
);

export type SubmitResult = { ok: true } | { ok: false; error: string };

export async function submitExam(attemptId: string, slug: string, given: unknown): Promise<SubmitResult> {
  try {
    await requireUser();
  } catch {
    return { ok: false, error: "unauthenticated" };
  }
  const parsed = answers.safeParse(given);
  if (!uuid.safeParse(attemptId).success || !parsed.success) return { ok: false, error: "invalid" };
  const supabase = await createClient();
  const { error } = await supabase.rpc("submit_exam", {
    p_attempt: attemptId,
    p_answers: parsed.data,
    p_locale: await getLocale(),
  });
  if (error) return { ok: false, error: error.message };
  revalidatePath(`/exams/${slug}`, "layout");
  revalidatePath("/dashboard");
  return { ok: true };
}

const practicalResults = z.record(
  uuid,
  z.object({ tests: z.array(z.object({ id: uuid, passed: z.boolean() })).max(100) }),
);

export type PracticalResult =
  | { ok: true; data: { passed: boolean; failingTests: number; xpAwarded: number } }
  | { ok: false; error: string };

export async function submitPracticalExam(
  examId: string,
  slug: string,
  results: unknown,
): Promise<PracticalResult> {
  try {
    await requireUser();
  } catch {
    return { ok: false, error: "unauthenticated" };
  }
  const parsed = practicalResults.safeParse(results);
  if (!uuid.safeParse(examId).success || !parsed.success) return { ok: false, error: "invalid" };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("submit_practical_exam", {
    p_exam: examId,
    p_results: parsed.data,
  });
  if (error) return { ok: false, error: error.message };
  revalidatePath(`/exams/${slug}`);
  revalidatePath("/dashboard");
  return { ok: true, data: data as { passed: boolean; failingTests: number; xpAwarded: number } };
}
