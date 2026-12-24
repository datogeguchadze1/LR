import "server-only";
import { cache } from "react";
import { z } from "zod";
import { document as documentSchema, type LessonDocument } from "@/features/content/blocks";
import { pick } from "@/features/learn/queries";
import type { Locale } from "@/lib/i18n/config";
import { createClient } from "@/lib/supabase/server";
import { stepPassed, toResults, type StepTest } from "./steps";

export type GuidedSummary = {
  slug: string;
  title: string;
  intro: string;
  runtime: string;
  difficulty: string;
  minutes: number;
  directionSlug: string;
  stepCount: number;
  stepsDone: number;
  started: boolean;
  passed: boolean;
};

const stepsSchema = z.array(
  z.object({ title: z.string(), body: documentSchema, hints: z.array(z.string()).default([]) }),
);

const parseDocument = (value: unknown): LessonDocument =>
  documentSchema.safeParse(value).data ?? { blocks: [] };

function firstParagraph(brief: unknown): string {
  const block = parseDocument(brief).blocks.find((b) => b.type === "paragraph");
  return block?.type === "paragraph" ? block.text : "";
}

function group(rows: { step: number; position: number; id: string; mandatory: boolean }[], count: number) {
  return Array.from({ length: count }, (_, i) =>
    rows.filter((r) => r.step === i + 1).sort((a, b) => a.position - b.position),
  );
}

/** Every published project, in the order of the curriculum. */
export const getGuidedProjects = cache(async (locale: Locale, userId: string): Promise<GuidedSummary[]> => {
  const supabase = await createClient();
  const [{ data }, { data: progress }] = await Promise.all([
    supabase
      .from("learning_projects")
      .select(
        `id, slug, runtime, difficulty, estimated_minutes, position, directions(slug, kind, position),
         learning_project_translations(locale, title, brief),
         learning_project_tests(id, step, position, mandatory)`,
      )
      .eq("status", "published"),
    supabase
      .from("learning_project_progress")
      .select("project_id, status, last_result, code")
      .eq("user_id", userId),
  ]);
  const order = (p: NonNullable<typeof data>[number]) => [
    p.directions?.kind === "core" ? 0 : 1,
    p.directions?.position ?? 0,
    p.position,
  ];
  return [...(data ?? [])]
    .sort((a, b) => {
      const [x, y] = [order(a), order(b)];
      return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
    })
    .map((p) => {
      const t = pick(p.learning_project_translations, locale);
      const own = progress?.find((x) => x.project_id === p.id);
      const results = toResults(own?.last_result);
      const count = Math.max(0, ...p.learning_project_tests.map((x) => x.step));
      const steps = group(p.learning_project_tests, count) as unknown as StepTest[][];
      const passed = own?.status === "passed";
      return {
        slug: p.slug,
        title: t?.title ?? p.slug,
        intro: firstParagraph(t?.brief),
        runtime: p.runtime,
        difficulty: p.difficulty,
        minutes: p.estimated_minutes,
        directionSlug: p.directions?.slug ?? "",
        stepCount: count,
        stepsDone: passed ? count : steps.filter((tests) => stepPassed(tests, results)).length,
        started: Boolean(own),
        passed,
      };
    });
});

export type GuidedProjectPage = {
  id: string;
  slug: string;
  title: string;
  brief: LessonDocument;
  requirements: string[];
  runtime: string;
  difficulty: string;
  minutes: number;
  direction: { slug: string; title: string } | null;
  starter: string;
  steps: { title: string; body: LessonDocument; hints: string[]; tests: StepTest[] }[];
  progress: { code: string | null; lastResult: unknown; passed: boolean; solutionRevealed: boolean } | null;
};

export const getGuidedProject = cache(
  async (slug: string, locale: Locale, userId: string): Promise<GuidedProjectPage | null> => {
    const supabase = await createClient();
    const { data: p } = await supabase
      .from("learning_projects")
      .select(
        `id, slug, runtime, difficulty, estimated_minutes, starter_files,
         directions(slug, direction_translations(locale, title)),
         learning_project_translations(locale, title, brief, requirements, steps),
         learning_project_tests(id, name, kind, code, mandatory, step, position)`,
      )
      .eq("slug", slug)
      .eq("status", "published")
      .maybeSingle();
    if (!p) return null;
    const { data: own } = await supabase
      .from("learning_project_progress")
      .select("code, last_result, status, solution_revealed")
      .eq("user_id", userId)
      .eq("project_id", p.id)
      .maybeSingle();

    const t = pick(p.learning_project_translations, locale);
    const steps = stepsSchema.safeParse(t?.steps).data ?? [];
    return {
      id: p.id,
      slug: p.slug,
      title: t?.title ?? p.slug,
      brief: parseDocument(t?.brief),
      requirements: t?.requirements ?? [],
      runtime: p.runtime,
      difficulty: p.difficulty,
      minutes: p.estimated_minutes,
      direction: p.directions
        ? {
            slug: p.directions.slug,
            title: pick(p.directions.direction_translations, locale)?.title ?? p.directions.slug,
          }
        : null,
      starter: String((p.starter_files as { main?: string } | null)?.main ?? ""),
      steps: steps.map((step, i) => ({
        ...step,
        tests: p.learning_project_tests
          .filter((x) => x.step === i + 1)
          .sort((a, b) => a.position - b.position)
          .map((x) => ({
            id: x.id,
            name: x.name,
            kind: x.kind as StepTest["kind"],
            code: x.code,
            mandatory: x.mandatory,
          })),
      })),
      progress: own
        ? {
            code: own.code,
            lastResult: own.last_result,
            passed: own.status === "passed",
            solutionRevealed: own.solution_revealed,
          }
        : null,
    };
  },
);
