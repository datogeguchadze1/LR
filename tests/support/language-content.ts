import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { exerciseSource, questionSource } from "@/features/content/source";
import type { RunResponse, TestSpec } from "@/features/runner/worker-main";

/**
 * Quality gate for Python, C# and SQL content, run the way the sandbox runs it:
 *
 * - solutions pass every test and starter code does not;
 * - runnable snippets finish without an error. A snippet that fails on purpose
 *   contains the comment `# error` or `// error` in the line that raises;
 * - a comment after a print call at the end of a line, such as `print(x)  # 3`, is what it prints;
 * - the answers of "predict the output" tasks are what the program really prints;
 * - a line of C# for which the compiler has a warning contains the comment `// warning`.
 * - a block with the title "result" after a runnable SQL snippet is exactly what the snippet prints.
 *   `npx tsx scripts/dev/sql-results.ts` writes these blocks. For a task to predict the output of
 *   SQL, the answer is the rows of the last result, without its heading.
 *
 * The lessons are divided among several test files, which run at the same time.
 */

const root = join(process.cwd(), "src", "content", "directions");

export type Language = {
  /** The language of code blocks and the runtime of exercises. */
  name: "python" | "csharp" | "sql";
  run: (code: string, tests?: TestSpec[]) => Promise<RunResponse>;
  /** A line that prints, with a comment about the output. */
  printed?: RegExp;
  error: RegExp;
};

const read = (file: string) =>
  existsSync(file) ? readFileSync(file, "utf8").replace(/\r\n/g, "\n") : undefined;
const list = (file: string) => (parse(read(file) ?? "[]") as unknown[]) ?? [];

/** Warnings of the C# compiler: `Program.cs(3,1): warning CS8602: ...`. */
const warnings = (result: RunResponse) => result.console.filter((e) => e.level === "warn");
const warnedLines = (result: RunResponse) => [
  ...new Set(warnings(result).map((e) => Number(/\((\d+),/.exec(e.text)?.[1]))),
];

/** Runnable SQL snippets that are followed by a block with their result. */
export const resultBlocks = (markdown: string) =>
  [
    ...markdown.matchAll(
      /^```sql(?: title="[^"]+")? runnable\n((?:(?!```).*\n)*)```\n\n```text title="result"\n([\s\S]*?)^```/gm,
    ),
  ].map(([, code, shown]) => ({ code, shown }));

/** Errors are shown under the output, so a prediction ends with the name of the error if there is one. */
const normalize = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n")
    .trim();

/** The rows of the last table that a SQL program printed. */
const lastRows = (text: string) =>
  /-[-+]*\n((?:(?!.*-\+-).*\n)*)\(\d+ rows?\)$/.exec(text)?.[1].replace(/^ +/gm, "") ?? "";

export function checkContent(
  { name: language, run, printed, error }: Language,
  shard: number,
  shards: number,
) {
  const allLessons = readdirSync(root)
    .filter((direction) => new RegExp(`^\\d+-${language}`).test(direction))
    .flatMap((direction) => {
      const dir = join(root, direction, "lessons");
      return existsSync(dir) ? readdirSync(dir).map((slug) => join(dir, slug)) : [];
    });
  // The English and the Georgian page contain the same programs, so each one runs once.
  const runs = new Map<string, Promise<RunResponse>>();
  const output = async (code: string) => {
    if (!runs.has(code)) runs.set(code, run(code));
    const result = await runs.get(code)!;
    const lines = result.console.filter((e) => e.level !== "warn");
    return { result, text: lines.map((e) => e.text).join("\n") };
  };
  const lessons = allLessons.filter((_, i) => i % shards === shard);

  it("finds the lessons", () => expect(allLessons.length).toBeGreaterThan(0));

  describe.each(lessons.map((dir) => [dir.split(/[\\/]/).at(-1)!, dir] as const))("%s", (_name, dir) => {
    const exercises = list(join(dir, "exercises.yaml")).map((e) => exerciseSource.parse(e));
    const questions = list(join(dir, "quiz.yaml")).map((q) => questionSource.parse(q));

    const coded = exercises.filter((e) => e.tests.length > 0).map((e) => [e.slug, e] as const);
    it.each(coded)("%s: solution passes, starter does not", { timeout: 90_000 }, async (_slug, ex) => {
      expect(ex.runtime).toBe(language);
      const tests = ex.tests.map(({ key, name, kind, code }) => ({ id: key, name, kind, code }));
      for (const code of new Set([ex.en.solution, ex.ka.solution])) {
        const result = await run(code, tests);
        expect(result.error).toBeUndefined();
        expect(result.tests?.filter((t) => !t.passed)).toEqual([]);
        expect(result.tests).toHaveLength(tests.length);
        expect(warnings(result)).toEqual([]);
      }
      const mandatory = new Set(ex.tests.filter((t) => t.mandatory).map((t) => t.key));
      const starter = await run(ex.en.starter, tests);
      expect(starter.tests?.some((t) => mandatory.has(t.id) && !t.passed)).toBe(true);
    });

    const predictions = [
      ...exercises
        .filter((e) => e.type === "predict_output")
        .flatMap((e) =>
          (["en", "ka"] as const).map((locale) => ({
            name: `${e.slug}/${locale}`,
            code: new RegExp(`\`\`\`${language}\\n([\\s\\S]*?)\`\`\``).exec(e[locale].prompt)?.[1] ?? "",
            expected: String(e.answer?.output),
          })),
        ),
      ...questions
        .filter((q) => q.type === "predict_output")
        .map((q) => ({ name: q.key, code: q.code ?? "", expected: String(q.correct.output) })),
    ];
    if (predictions.length) {
      it.each(predictions.map((p) => [p.name, p] as const))(
        "%s: the answer is what the program prints",
        { timeout: 90_000 },
        async (_label, { code, expected }) => {
          expect(code.trim()).not.toBe("");
          const { result, text } = await output(code);
          expect(result.error).toBeUndefined();
          expect(normalize(language === "sql" ? lastRows(text) : text)).toBe(normalize(expected));
        },
      );
    }

    const snippets = (["en", "ka"] as const).flatMap((locale) =>
      [
        ...(read(join(dir, `${locale}.md`)) ?? "").matchAll(
          new RegExp(`^\`\`\`${language}(?: title="[^"]+")? runnable\\n([\\s\\S]*?)^\`\`\``, "gm"),
        ),
      ].map(([, code], i) => [`${locale} snippet ${i + 1}: ${code.trim().split("\n")[0]}`, code] as const),
    );
    it.each(snippets)("%s", { timeout: 90_000 }, async (_label, code) => {
      const { result, text } = await output(code);
      const lines = code.split("\n");
      const failing = lines.findIndex((line) => error.test(line)) + 1;
      if (language === "sql" && failing && !result.error) {
        // The error happened in a transaction, and the program went on after it.
        expect(text).toContain(`Line ${failing}: `);
      } else if (failing) expect(result.error?.line, result.error?.traceback).toBe(failing);
      else expect(result.error?.traceback).toBeUndefined();

      if (language === "csharp") {
        const marked = lines.flatMap((line, i) => (/\/\/ warning\b/.test(line) ? [i + 1] : []));
        expect(
          warnedLines(result),
          warnings(result)
            .map((e) => e.text)
            .join("\n"),
        ).toEqual(marked);
      }
      const shown = text.split("\n").map((line) => line.trim());
      let from = 0;
      for (const line of lines) {
        const comment = printed?.exec(line)?.[1];
        if (!comment || /^(error|warning)\b/.test(comment)) continue;
        const at = shown.indexOf(comment.trim(), from);
        expect(at, `"${line.trim()}" but the program printed:\n${text}`).toBeGreaterThanOrEqual(0);
        from = at + 1;
      }
    });

    if (language === "sql") {
      it.each(["en", "ka"])("%s: the shown results are what the snippets print", async (locale) => {
        const markdown = read(join(dir, `${locale}.md`)) ?? "";
        const results = resultBlocks(markdown);
        expect(results).toHaveLength(markdown.split('```text title="result"').length - 1);
        for (const { code, shown } of results) {
          expect(normalize((await output(code)).text)).toBe(normalize(shown));
        }
      });
    }

    it("has the same code blocks in both languages", () => {
      const blocks = (locale: string) =>
        [...(read(join(dir, `${locale}.md`)) ?? "").matchAll(/^```.*$/gm)].map(([line]) => line);
      expect(blocks("ka")).toEqual(blocks("en"));
    });
  });
}
