import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { exerciseSource, questionSource } from "@/features/content/source";
import { runPython } from "./python";

/**
 * Quality gate for Python content, run the way the sandbox runs it:
 *
 * - solutions pass every test and starter code does not;
 * - runnable snippets finish without an error. A snippet that fails on purpose
 *   contains the comment `# error` in the line that raises;
 * - a comment after a print call at the end of a line, `print(x)  # 3`, is what it prints;
 * - the answers of "predict the output" tasks are what Python really prints.
 *
 * The lessons are divided among several test files, which run at the same time.
 */

const root = join(process.cwd(), "src", "content", "directions");
const allLessons = readdirSync(root)
  .filter((direction) => /^\d+-python/.test(direction))
  .flatMap((direction) => {
    const dir = join(root, direction, "lessons");
    return existsSync(dir) ? readdirSync(dir).map((slug) => join(dir, slug)) : [];
  });

const read = (file: string) =>
  existsSync(file) ? readFileSync(file, "utf8").replace(/\r\n/g, "\n") : undefined;
const list = (file: string) => (parse(read(file) ?? "[]") as unknown[]) ?? [];

async function output(code: string) {
  const result = await runPython(code);
  return { result, text: result.console.map((e) => e.text).join("\n") };
}

/** Errors are shown under the output, so a prediction ends with the name of the error if there is one. */
const normalize = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n")
    .trim();

export function checkPythonContent(shard: number, shards: number) {
  const lessons = allLessons.filter((_, i) => i % shards === shard);

  it("finds the Python lessons", () => expect(allLessons.length).toBeGreaterThan(0));

  describe.each(lessons.map((dir) => [dir.split(/[\\/]/).at(-1)!, dir] as const))("%s", (_name, dir) => {
    const exercises = list(join(dir, "exercises.yaml")).map((e) => exerciseSource.parse(e));
    const questions = list(join(dir, "quiz.yaml")).map((q) => questionSource.parse(q));

    const coded = exercises.filter((e) => e.tests.length > 0).map((e) => [e.slug, e] as const);
    it.each(coded)("%s: solution passes, starter does not", { timeout: 90_000 }, async (_slug, ex) => {
      expect(ex.runtime).toBe("python");
      const tests = ex.tests.map(({ key, name, kind, code }) => ({ id: key, name, kind, code }));
      for (const code of new Set([ex.en.solution, ex.ka.solution])) {
        const result = await runPython(code, tests);
        expect(result.error).toBeUndefined();
        expect(result.tests?.filter((t) => !t.passed)).toEqual([]);
        expect(result.tests).toHaveLength(tests.length);
      }
      const mandatory = new Set(ex.tests.filter((t) => t.mandatory).map((t) => t.key));
      const starter = await runPython(ex.en.starter, tests);
      expect(starter.tests?.some((t) => mandatory.has(t.id) && !t.passed)).toBe(true);
    });

    const predictions = [
      ...exercises
        .filter((e) => e.type === "predict_output")
        .flatMap((e) =>
          (["en", "ka"] as const).map((locale) => ({
            name: `${e.slug}/${locale}`,
            code: /```python\n([\s\S]*?)```/.exec(e[locale].prompt)?.[1] ?? "",
            expected: String(e.answer?.output),
          })),
        ),
      ...questions
        .filter((q) => q.type === "predict_output")
        .map((q) => ({ name: q.key, code: q.code ?? "", expected: String(q.correct.output) })),
    ];
    if (predictions.length) {
      it.each(predictions.map((p) => [p.name, p] as const))(
        "%s: the answer is what Python prints",
        { timeout: 90_000 },
        async (_label, { code, expected }) => {
          expect(code.trim()).not.toBe("");
          const { result, text } = await output(code);
          expect(result.error).toBeUndefined();
          expect(normalize(text)).toBe(normalize(expected));
        },
      );
    }

    const snippets = (["en", "ka"] as const).flatMap((locale) =>
      [
        ...(read(join(dir, `${locale}.md`)) ?? "").matchAll(
          /^```python(?: title="[^"]+")? runnable\n([\s\S]*?)^```/gm,
        ),
      ].map(([, code], i) => [`${locale} snippet ${i + 1}: ${code.trim().split("\n")[0]}`, code] as const),
    );
    it.each(snippets)("%s", { timeout: 90_000 }, async (_label, code) => {
      const { result, text } = await output(code);
      const lines = code.split("\n");
      const failing = lines.findIndex((line) => /# error\b/.test(line)) + 1;
      if (failing) expect(result.error?.line, result.error?.traceback).toBe(failing);
      else expect(result.error?.traceback).toBeUndefined();

      const printed = text.split("\n").map((line) => line.trim());
      let from = 0;
      for (const line of lines) {
        const comment = /^\s*print\(.*\) {2}# (.+)$/.exec(line)?.[1];
        if (!comment || comment === "error") continue;
        const at = printed.indexOf(comment.trim(), from);
        expect(at, `"${line.trim()}" but the program printed:\n${text}`).toBeGreaterThanOrEqual(0);
        from = at + 1;
      }
    });

    it("has the same code blocks in both languages", () => {
      const blocks = (locale: string) =>
        [...(read(join(dir, `${locale}.md`)) ?? "").matchAll(/^```.*$/gm)].map(([line]) => line);
      expect(blocks("ka")).toEqual(blocks("en"));
    });
  });
}
