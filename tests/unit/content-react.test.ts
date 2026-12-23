// @vitest-environment jsdom
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { exerciseSource } from "@/features/content/source";
import { isNextApp } from "@/features/runner/next-app";
import { runReact } from "../support/react";

/**
 * Quality gate for React content, run the way the sandbox runs it: solutions pass
 * every test, starter code does not, and the examples in lessons render without
 * errors. An example that shows a mistake on purpose contains a comment `// error`.
 */

const root = join(process.cwd(), "src", "content", "directions");
const lessons = readdirSync(root).flatMap((direction) => {
  const dir = join(root, direction, "lessons");
  return existsSync(dir) ? readdirSync(dir).map((slug) => join(dir, slug)) : [];
});

const exercises = lessons.flatMap((dir) => {
  const file = join(dir, "exercises.yaml");
  if (!existsSync(file)) return [];
  return (parse(readFileSync(file, "utf8")) as unknown[])
    .map((e) => exerciseSource.parse(e))
    .filter((e) => e.runtime === "react")
    .map((e) => [e.slug, e] as const);
});

const examples = lessons.flatMap((dir) =>
  ["en", "ka"].flatMap((locale) => {
    const text = readFileSync(join(dir, `${locale}.md`), "utf8").replace(/\r\n/g, "\n");
    return [...text.matchAll(/^```jsx title="(.+?)" runnable\n([\s\S]*?)^```/gm)].map(
      ([, title, code]) => [`${dir.split(/[\\/]/).at(-1)}/${locale}/${title}`, code] as const,
    );
  }),
);

describe("React content", () => {
  // Previews stay alive, so a clock in an example goes on ticking. Such timers must
  // not fire after this file, when the simulated browser no longer exists.
  const { setTimeout: startTimeout, setInterval: startInterval } = globalThis;
  const timers: ReturnType<typeof setTimeout>[] = [];
  const recorded = <T extends typeof setTimeout | typeof setInterval>(start: T): T =>
    Object.assign((...args: Parameters<T>) => {
      const timer = (start as (...args: unknown[]) => ReturnType<typeof setTimeout>)(...args);
      timers.push(timer);
      return timer;
    }, start) as unknown as T;

  beforeAll(() => {
    globalThis.setTimeout = recorded(startTimeout);
    globalThis.setInterval = recorded(startInterval);
  });

  afterAll(() => {
    globalThis.setTimeout = startTimeout;
    globalThis.setInterval = startInterval;
    timers.forEach((timer) => clearTimeout(timer));
  });

  it("finds exercises and examples", () => {
    expect(exercises.length).toBeGreaterThan(0);
    expect(examples.length).toBeGreaterThan(0);
  });

  it.each(exercises)("%s: solution passes every test", async (_slug, exercise) => {
    const tests = exercise.tests.map(({ key, name, kind, code }) => ({ id: key, name, kind, code }));
    for (const locale of ["en", "ka"] as const) {
      const result = await runReact(exercise[locale].solution, tests);
      expect(result.error, locale).toBeUndefined();
      expect(
        result.tests?.filter((t) => !t.passed),
        locale,
      ).toEqual([]);
      expect(result.tests, locale).toHaveLength(tests.length);
    }
  });

  it.each(exercises)("%s: starter code does not already pass", async (_slug, exercise) => {
    const tests = exercise.tests
      .filter((t) => t.mandatory)
      .map(({ key, name, kind, code }) => ({ id: key, name, kind, code }));
    // One failing test is enough. Waiting for all of them in vain would take long.
    let failed = false;
    for (const test of tests) {
      failed = await runReact(exercise.en.starter, [test]).then(
        (result) => result.tests?.some((t) => !t.passed) ?? true,
        () => true,
      );
      if (failed) break;
    }
    expect(failed).toBe(true);
  });

  it.each(examples)("%s renders", async (_name, code) => {
    const result = await runReact(code, [], "preview");
    // Simulated Next.js pages are rendered asynchronously.
    await new Promise((resolve) => setTimeout(resolve, isNextApp(code) ? 150 : 20));
    expect(result.error).toBeUndefined();
    expect(result.hasApp, "has a component App").toBe(true);
    expect(document.getElementById("root")?.textContent).not.toBe("");
    const problems = result.console.filter((e) => e.level === "error" || e.level === "warn");
    if (/\/\/ error|\{\/\* error \*\/\}/.test(code)) expect(problems).not.toEqual([]);
    else expect(problems).toEqual([]);
  });
});
