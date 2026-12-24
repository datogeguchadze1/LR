/** Which steps of a guided project are open, worked out from the results of the last test run. */

export type StepTest = {
  id: string;
  name: string;
  kind: "unit" | "static" | "types";
  code: string;
  mandatory: boolean;
};

/** Test id -> passed. Tests of later steps have not run and are missing. */
export type Results = Record<string, boolean>;

export function toResults(lastResult: unknown): Results {
  const tests = (lastResult as { tests?: { id?: unknown; passed?: unknown }[] } | null)?.tests;
  if (!Array.isArray(tests)) return {};
  return Object.fromEntries(
    tests.flatMap((t) => (typeof t?.id === "string" ? [[t.id, t.passed === true] as const] : [])),
  );
}

export function stepPassed(tests: StepTest[], results: Results): boolean {
  return tests.every((t) => !t.mandatory || results[t.id]);
}

/**
 * The index of the last open step. A step opens when every step before it passes.
 * It stays open if a later change breaks an earlier step, because its tests have run.
 */
export function reachedStep(steps: { tests: StepTest[] }[], results: Results): number {
  let reached = 0;
  steps.forEach((step, i) => {
    if (step.tests.some((t) => t.id in results)) reached = i;
  });
  const allPass = steps.slice(0, reached + 1).every((step) => stepPassed(step.tests, results));
  return allPass ? Math.min(reached + 1, steps.length - 1) : reached;
}
