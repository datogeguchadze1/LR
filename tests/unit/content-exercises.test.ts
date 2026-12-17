import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { exerciseSource, questionSource } from "@/features/content/source";
import { createExpect } from "@/features/runner/expect";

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

const codeExercises = exercises.filter((e) => e.tests.length > 0);

describe("content exercises", () => {
  it("found exercises to check", () => {
    expect(exercises.length).toBeGreaterThan(0);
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
          `${code}\n;return [${units.map((t) => `async () => {\n${t.code}\n}`).join(",\n")}];`,
        )(sandboxExpect) as (() => Promise<void>)[];
        for (const [i, test] of units.entries()) {
          await expect(factories[i](), `${locale}: ${test.name}`).resolves.toBeUndefined();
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
          `${ex.en.starter}\n;return [${units.map((t) => `async () => {\n${t.code}\n}`).join(",\n")}];`,
        )(sandboxExpect) as (() => Promise<void>)[];
        for (const f of factories) await f().catch(() => failed++);
      } catch {
        failed = units.length;
      }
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
