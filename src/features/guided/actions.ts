"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/features/learn/actions";
import { requireUser } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";

/*
 * Every action refreshes the page. Without this, the back button could show a page
 * from before the save, and typing there would overwrite the newer code.
 */

const uuid = z.uuid();
const codeSchema = z.string().max(100_000);

async function call<T>(fn: string, args: Record<string, unknown>): Promise<ActionResult<T>> {
  try {
    await requireUser();
  } catch {
    return { ok: false, error: "unauthenticated" };
  }
  const supabase = await createClient();
  const { data, error } = await supabase.rpc(fn as never, args as never);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/(app)/learn/projects/[project]", "page");
  return { ok: true, data: data as T };
}

export async function saveProjectCode(projectId: string, code: string): Promise<ActionResult<string>> {
  if (!uuid.safeParse(projectId).success || !codeSchema.safeParse(code).success) {
    return { ok: false, error: "invalid" };
  }
  return call<string>("save_project_code", { p_project: projectId, p_code: code });
}

const runResults = z.object({
  tests: z
    .array(z.object({ id: uuid, passed: z.boolean(), message: z.string().max(500).optional() }))
    .max(200),
});

export type ProjectRunResult = {
  passed: boolean;
  xpAwarded: number;
  solutionRevealed: boolean;
  status: string;
};

export async function recordProjectRun(
  projectId: string,
  results: z.infer<typeof runResults>,
): Promise<ActionResult<ProjectRunResult>> {
  const parsed = runResults.safeParse(results);
  if (!uuid.safeParse(projectId).success || !parsed.success) return { ok: false, error: "invalid" };
  return call<ProjectRunResult>("record_project_run", { p_project: projectId, p_results: parsed.data });
}

export async function revealProjectSolution(projectId: string, step: number): Promise<ActionResult<string>> {
  if (!uuid.safeParse(projectId).success || !z.number().int().min(1).max(50).safeParse(step).success) {
    return { ok: false, error: "invalid" };
  }
  return call<string>("reveal_project_solution", { p_project: projectId, p_step: step });
}
