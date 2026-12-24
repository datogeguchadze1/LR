import { createExpect } from "@/features/runner/expect";
import { moduleSource, runTypeTest, stripExports } from "@/features/runner/type-check";
import type { RunResponse, TestOutcome, TestSpec } from "@/features/runner/worker-main";
import { compileInNode } from "./typescript";

/** Runs the tests of JavaScript and TypeScript code in Node.js, in the way of worker-main.ts and run.ts. */
export async function runJavaScript(
  code: string,
  tests: TestSpec[],
  runtime: "browser" | "typescript" = "browser",
): Promise<Pick<RunResponse, "error" | "tests">> {
  const { expect } = createExpect();
  const silent = { log() {}, info() {}, warn() {}, error() {}, table() {} };
  const units = tests.filter((t) => t.kind === "unit");
  const js = runtime === "typescript" ? stripExports((await compileInNode(moduleSource(code))).js) : code;
  const outcomes: TestOutcome[] = [];
  const attempt = async (test: TestSpec, action: () => unknown) => {
    try {
      await action();
      outcomes.push({ id: test.id, name: test.name, passed: true });
    } catch (error) {
      outcomes.push({ id: test.id, name: test.name, passed: false, message: String(error) });
    }
  };
  let factories: (() => Promise<void>)[] = [];
  let failure: Error | undefined;
  try {
    factories = new Function(
      "expect",
      "console",
      `${js}\n;return [${units.map((t) => `async () => {\n${t.code}\n}`).join(",\n")}];`,
    )(expect, silent) as (() => Promise<void>)[];
  } catch (error) {
    failure = error as Error;
  }
  for (const [i, test] of units.entries()) {
    await attempt(test, () => {
      if (failure) throw failure;
      return factories[i]();
    });
  }
  for (const test of tests.filter((t) => t.kind === "static")) {
    await attempt(test, () => new Function("expect", "source", test.code)(expect, code));
  }
  for (const test of tests.filter((t) => t.kind === "types")) {
    outcomes.push(await runTypeTest(compileInNode, code, test));
  }
  return { tests: outcomes, ...(failure ? { error: { name: failure.name, message: failure.message } } : {}) };
}
