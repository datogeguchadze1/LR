import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { learningProjectSource, projectSolutions } from "@/features/content/source";
import type { RunResponse, TestSpec } from "@/features/runner/worker-main";

/**
 * Quality gate for guided projects: the solution of every step passes the tests of
 * this step and of all steps before it, and the code before the step does not.
 */

const root = join(process.cwd(), "src", "content", "directions");

export const projects = readdirSync(root).flatMap((direction) => {
  const dir = join(root, direction, "projects");
  if (!existsSync(dir)) return [];
  return readdirSync(dir).map((file) =>
    learningProjectSource.parse(parse(readFileSync(join(dir, file), "utf8").replace(/\r\n/g, "\n"))),
  );
});

export type RunProject = (code: string, tests: TestSpec[]) => Promise<Pick<RunResponse, "error" | "tests">>;

export function checkProjects(runtime: string, run: RunProject) {
  const own = projects.filter((p) => p.runtime === runtime);
  it(`finds projects for ${runtime}`, () => expect(own.length).toBeGreaterThan(0));

  describe.each(own.map((p) => [p.slug, p] as const))("%s", (_slug, project) => {
    const solutions = projectSolutions(project);
    const specs = project.steps.map((step) =>
      step.tests.map(({ key, name, kind, code }) => ({ id: key, name, kind, code })),
    );
    it.each(project.steps.map((step, i) => [i + 1, step.title.en] as const))(
      "step %i: %s",
      { timeout: 90_000 },
      async (number) => {
        const tests = specs.slice(0, number).flat();
        const result = await run(solutions[number - 1], tests);
        expect(result.error).toBeUndefined();
        expect(result.tests?.filter((t) => !t.passed)).toEqual([]);
        expect(result.tests).toHaveLength(tests.length);

        const before = await run(solutions[number - 2] ?? project.starter, specs[number - 1]);
        const mandatory = new Set(
          project.steps[number - 1].tests.filter((t) => t.mandatory).map((t) => t.key),
        );
        expect(before.tests?.some((t) => mandatory.has(t.id) && !t.passed)).toBe(true);
      },
    );
  });
}
