"use client";

import { runInSandbox } from "./sandbox";
import { describeDiagnostic, moduleSource, runTypeTest, stripExports } from "./type-check";
import type { RunResponse, TestSpec } from "./worker-main";

/**
 * Runs lesson snippets and exercise tests. JavaScript goes straight to the
 * sandbox. TypeScript is checked and compiled first; like the real compiler, it
 * still runs when there are type errors, which are reported next to the output.
 */

async function prepareTypeScript(code: string) {
  const { compileTypeScript } = await import("./typescript");
  const source = moduleSource(code);
  const { diagnostics, js } = await compileTypeScript(source);
  return {
    compile: compileTypeScript,
    js: stripExports(js),
    typeErrors: diagnostics.map((d) => describeDiagnostic(source, d)),
  };
}

export type RunResult = RunResponse & { typeErrors?: string[] };

export async function runScript(code: string, typescript: boolean): Promise<RunResult> {
  if (!typescript) return runInSandbox({ mode: "script", code });
  const { js, typeErrors } = await prepareTypeScript(code);
  return { ...(await runInSandbox({ mode: "script", code: js })), typeErrors };
}

export async function runTests(
  { code, runtime, tests }: { code: string; runtime: string; tests: TestSpec[] },
  timeoutMs: number,
): Promise<RunResult> {
  if (runtime !== "typescript") return runInSandbox({ mode: "tests", code, tests }, timeoutMs);

  const { compile, js, typeErrors } = await prepareTypeScript(code);
  const typeTests = tests.filter((t) => t.kind === "types");
  const [response, typeOutcomes] = await Promise.all([
    runInSandbox(
      { mode: "tests", code: js, source: code, tests: tests.filter((t) => t.kind !== "types") },
      timeoutMs,
    ),
    Promise.all(typeTests.map((test) => runTypeTest(compile, code, test))),
  ]);
  const byId = new Map([...(response.tests ?? []), ...typeOutcomes].map((o) => [o.id, o]));
  return { ...response, tests: tests.flatMap((t) => byId.get(t.id) ?? []), typeErrors };
}

/** Type errors and a runtime error as one text for the output panel. */
export function errorText(result: RunResult): string | undefined {
  const runtime = result.error ? [`${result.error.name}: ${result.error.message}`] : [];
  const all = [...(result.typeErrors ?? []), ...runtime];
  return all.length ? all.join("\n") : undefined;
}
