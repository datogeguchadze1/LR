"use client";

import { runInSandbox } from "./sandbox";
import { describeDiagnostic, moduleSource, runTypeTest, stripExports } from "./type-check";
import type { RunResponse, TestSpec } from "./worker-main";

/**
 * Runs lesson snippets and exercise tests. JavaScript goes straight to the
 * sandbox. TypeScript is checked and compiled first; like the real compiler, it
 * still runs when there are type errors, which are reported next to the output.
 * Python, C# and SQL have their own sandboxes, see worker-sandbox.ts.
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

export type RunResult = RunResponse & {
  typeErrors?: string[];
  /** React code that can be shown with ReactPreview. */
  preview?: string;
};

/** Compiles React code, or the files of a Next.js app, and its tests. Syntax errors are returned instead of a body. */
export async function prepareReact(code: string, tests: TestSpec[] = []) {
  const { compileJsx } = await import("./typescript");
  const { reactBody, testsSource, transformModule } = await import("./react-transform");
  const { buildNextApp, isNextApp, nextBody } = await import("./next-app");
  if (isNextApp(code)) {
    try {
      const { app, errors } = await buildNextApp(code, compileJsx, describeDiagnostic);
      if (!app) return { errors };
      const js = await compileJsx(testsSource(tests.filter((t) => t.kind === "unit")));
      return { body: nextBody(app, transformModule(js.js)) };
    } catch (error) {
      return { errors: [error instanceof Error ? error.message : String(error)] };
    }
  }
  const source = moduleSource(code);
  const compiled = await compileJsx(source);
  if (compiled.diagnostics.length) {
    return { errors: compiled.diagnostics.map((d) => describeDiagnostic(source, d)) };
  }
  const compiledTests = await compileJsx(testsSource(tests.filter((t) => t.kind === "unit")));
  try {
    return { body: reactBody(compiled.js, compiledTests.js) };
  } catch (error) {
    return { errors: [error instanceof Error ? error.message : String(error)] };
  }
}

async function runReact(code: string, tests: TestSpec[], timeoutMs: number): Promise<RunResult> {
  const { body, errors } = await prepareReact(code, tests);
  if (!body) {
    const message = errors?.[0] ?? "";
    return {
      console: [],
      durationMs: 0,
      typeErrors: errors,
      tests: tests.map(({ id, name }) => ({ id, name, passed: false, message })),
    };
  }
  const { runReactTests } = await import("./react-sandbox");
  // Tests that wait for an element in vain take a second each. Endless loops are stopped by the guard.
  const limit = Math.max(timeoutMs, 15_000);
  const response = await runReactTests({ mode: "tests", body, source: code, tests }, limit);
  return { ...response, ...(response.hasApp ? { preview: body } : {}) };
}

async function runPythonCode(code: string, tests?: TestSpec[], timeoutMs?: number): Promise<RunResult> {
  const { runPython } = await import("./python-sandbox");
  return runPython({ code, tests }, timeoutMs);
}

async function runCSharpCode(code: string, tests?: TestSpec[], timeoutMs?: number): Promise<RunResult> {
  const { runCSharp } = await import("./csharp-sandbox");
  return runCSharp({ code, tests }, timeoutMs);
}

async function runSqlCode(code: string, tests?: TestSpec[], timeoutMs?: number): Promise<RunResult> {
  const { runSql } = await import("./sql-sandbox");
  return runSql({ code, tests }, timeoutMs);
}

export async function runScript(code: string, language: string): Promise<RunResult> {
  if (language === "python") return runPythonCode(code);
  if (language === "csharp") return runCSharpCode(code);
  if (language === "sql") return runSqlCode(code);
  if (language !== "ts") return runInSandbox({ mode: "script", code });
  const { js, typeErrors } = await prepareTypeScript(code);
  return { ...(await runInSandbox({ mode: "script", code: js })), typeErrors };
}

export async function runTests(
  { code, runtime, tests }: { code: string; runtime: string; tests: TestSpec[] },
  timeoutMs: number,
): Promise<RunResult> {
  if (runtime === "react") return runReact(code, tests, timeoutMs);
  if (runtime === "python") return runPythonCode(code, tests, timeoutMs);
  if (runtime === "csharp") return runCSharpCode(code, tests, timeoutMs);
  if (runtime === "sql") return runSqlCode(code, tests, timeoutMs);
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
  const runtime = result.error
    ? [result.error.traceback ?? `${result.error.name}: ${result.error.message}`]
    : [];
  const all = [...(result.typeErrors ?? []), ...runtime];
  return all.length ? all.join("\n") : undefined;
}
