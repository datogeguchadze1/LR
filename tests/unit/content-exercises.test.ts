import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { exerciseSource, questionSource } from "@/features/content/source";
import { createExpect } from "@/features/runner/expect";
import { moduleSource, runTypeTest, stripExports } from "@/features/runner/type-check";
import { compileInNode } from "../support/typescript";

/**
 * Content quality gate: every code exercise's reference solution must pass all of
 * its tests (mandatory and optional), run the same way the browser sandbox runs
 * them, and every answer key must be consistent with its options.
 */

const root = join(process.cwd(), "src", "content", "directions");
const lessonDirs = readdirSync(root).flatMap((d) => {
  const lessons = join(root, d, "lessons");
  return existsSync(lessons) ? readdirSync(lessons).map((l) => join(lessons, l)) : [];
});

const exercises = lessonDirs.flatMap((dir) => {
  const file = join(dir, "exercises.yaml");
  return existsSync(file)
    ? (parse(readFileSync(file, "utf8")) as unknown[]).map((e) => exerciseSource.parse(e))
    : [];
});
const questions = lessonDirs.flatMap((dir) => {
  const file = join(dir, "quiz.yaml");
  return existsSync(file)
    ? (parse(readFileSync(file, "utf8")) as unknown[]).map((q) => questionSource.parse(q))
    : [];
});

// React exercises need a document: see content-react.test.ts. Python and C#: see content-python-1.test.ts and content-csharp-1.test.ts.
const codeExercises = exercises.filter(
  (e) => e.tests.length > 0 && !["react", "python", "csharp", "sql"].includes(e.runtime),
);

type CodeExercise = (typeof codeExercises)[number];

/** TypeScript is compiled first, as in src/features/runner/run.ts. */
async function runnable(ex: CodeExercise, code: string): Promise<string> {
  if (ex.runtime !== "typescript") return code;
  return stripExports((await compileInNode(moduleSource(code))).js);
}

function typeOutcomes(ex: CodeExercise, code: string) {
  const tests = ex.tests.filter((t) => t.kind === "types");
  return Promise.all(
    tests.map((t) =>
      runTypeTest(compileInNode, code, { id: t.key, name: t.name, kind: "types", code: t.code }),
    ),
  );
}

describe("content exercises", () => {
  it("found exercises to check", () => {
    expect(exercises.length).toBeGreaterThan(0);
  });

  it("only TypeScript exercises have type tests, and all of them do", () => {
    for (const ex of codeExercises) {
      const typed = ex.tests.some((t) => t.kind === "types" && t.mandatory);
      expect(typed, ex.slug).toBe(ex.runtime === "typescript");
    }
  });

  it.each(codeExercises.map((e) => [e.slug, e] as const))(
    "%s: solution passes every test",
    async (_slug, ex) => {
      for (const locale of ["en", "ka"] as const) {
        const code = ex[locale].solution;
        expect(code.trim(), `${locale} solution`).not.toBe("");
        const { expect: sandboxExpect } = createExpect();
        const units = ex.tests.filter((t) => t.kind === "unit");
        const factories = new Function(
          "expect",
          `${await runnable(ex, code)}\n;return [${units.map((t) => `async () => {\n${t.code}\n}`).join(",\n")}];`,
        )(sandboxExpect) as (() => Promise<void>)[];
        for (const [i, test] of units.entries()) {
          await expect(factories[i](), `${locale}: ${test.name}`).resolves.toBeUndefined();
        }
        for (const outcome of await typeOutcomes(ex, code)) {
          expect(outcome.message, `${locale}: ${outcome.name}`).toBeUndefined();
        }
        for (const test of ex.tests.filter((t) => t.kind === "static")) {
          expect(
            () => new Function("expect", "source", test.code)(sandboxExpect, code),
            test.name,
          ).not.toThrow();
        }
      }
    },
  );

  it.each(codeExercises.map((e) => [e.slug, e] as const))(
    "%s: starter code does not already pass",
    async (_slug, ex) => {
      if (!ex.en.starter.trim()) return;
      const { expect: sandboxExpect } = createExpect();
      const units = ex.tests.filter((t) => t.kind === "unit" && t.mandatory);
      let failed = 0;
      try {
        const factories = new Function(
          "expect",
          `${await runnable(ex, ex.en.starter)}\n;return [${units.map((t) => `async () => {\n${t.code}\n}`).join(",\n")}];`,
        )(sandboxExpect) as (() => Promise<void>)[];
        for (const f of factories) {
          await f().catch(() => failed++);
          if (failed > 0) return; // One failing test is enough.
        }
      } catch {
        failed = units.length;
      }
      failed += (await typeOutcomes(ex, ex.en.starter)).filter((o) => !o.passed).length;
      expect(failed).toBeGreaterThan(0);
    },
  );

  it.each(exercises.filter((e) => e.type === "multiple_choice").map((e) => [e.slug, e] as const))(
    "%s: answer key points at existing options in both languages",
    (_slug, ex) => {
      const correct = (ex.answer as { correct: number[] }).correct;
      for (const locale of ["en", "ka"] as const) {
        expect(ex[locale].options.length).toBeGreaterThan(Math.max(...correct));
      }
      expect(ex.en.options.length).toBe(ex.ka.options.length);
    },
  );

  it.each(exercises.filter((e) => e.type === "fill_blanks").map((e) => [e.slug, e] as const))(
    "%s: one accepted-answer list per blank",
    (_slug, ex) => {
      const blanks = (ex.answer as { blanks: string[][] }).blanks;
      for (const locale of ["en", "ka"] as const) {
        expect((ex[locale].options[0].match(/___/g) ?? []).length).toBe(blanks.length);
      }
    },
  );

  it.each(questions.filter((q) => "correct" in q.correct).map((q) => [q.key, q] as const))(
    "question %s: options align across languages and the key is in range",
    (_key, q) => {
      const correct = (q.correct as { correct: number[] }).correct;
      expect(q.options.en.length).toBe(q.options.ka.length);
      expect(q.options.en.length).toBeGreaterThan(Math.max(...correct));
    },
  );
});
