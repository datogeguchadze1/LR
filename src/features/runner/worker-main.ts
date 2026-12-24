/**
 * Runs inside a Web Worker created by the sandbox iframe. Serialised with
 * Function.prototype.toString, so it must not reference anything outside itself
 * except `createExpect`, which is injected next to it.
 */
import type { createExpect as CreateExpect } from "./expect";

export type ConsoleEntry = {
  level: "log" | "info" | "warn" | "error";
  text: string;
  /** A table of text, whose lines must not wrap. */
  table?: boolean;
};

export type TestSpec = { id: string; name: string; kind: "unit" | "static" | "types"; code: string };

export type RunRequest =
  | { mode: "script"; code: string }
  | {
      mode: "tests";
      code: string;
      /** What static tests read. Differs from `code` when it was compiled from TypeScript. */
      source?: string;
      tests: TestSpec[];
    };

export type TestOutcome = {
  id: string;
  name: string;
  passed: boolean;
  message?: string;
  expected?: string;
  actual?: string;
};

export type RunResponse = {
  console: ConsoleEntry[];
  /** `traceback` is only set by Python, C# and SQL. */
  error?: { name: string; message: string; line?: number; traceback?: string };
  tests?: TestOutcome[];
  durationMs: number;
};

export function workerMain(createExpect: typeof CreateExpect) {
  const { expect, format } = createExpect();
  const MAX_ENTRIES = 500;
  const MAX_TEXT = 4000;

  const scope = self as unknown as {
    onmessage: ((event: MessageEvent<RunRequest>) => void) | null;
    postMessage: (message: RunResponse) => void;
  };

  function describe(value: unknown): string {
    return typeof value === "string" ? value : format(value);
  }

  scope.onmessage = async (event) => {
    const request = event.data;
    const entries: ConsoleEntry[] = [];
    const push =
      (level: ConsoleEntry["level"]) =>
      (...args: unknown[]) => {
        if (entries.length >= MAX_ENTRIES) return;
        entries.push({ level, text: args.map(describe).join(" ").slice(0, MAX_TEXT) });
      };
    const sandboxConsole = {
      log: push("log"),
      info: push("info"),
      debug: push("log"),
      warn: push("warn"),
      error: push("error"),
      table: (data: unknown) => push("log")(data),
    };
    Object.defineProperty(self, "console", { value: sandboxConsole, configurable: true });

    const started = performance.now();
    const response: RunResponse = { console: entries, durationMs: 0 };

    const errorInfo = (error: unknown) => {
      const e = error instanceof Error ? error : new Error(String(error));
      const line = /<anonymous>:(\d+):\d+/.exec(e.stack ?? "")?.[1];
      return { name: e.name, message: e.message, ...(line ? { line: Number(line) - 2 } : {}) };
    };

    try {
      if (request.mode === "script") {
        // Wrapped in an async function so top-level await works in snippets.
        const run = new Function("console", `return (async () => {\n${request.code}\n})();`);
        await run(sandboxConsole);
      } else {
        const unitTests = request.tests.filter((t) => t.kind === "unit");
        const body =
          `${request.code}\n;return [` +
          unitTests.map((t) => `async () => {\n${t.code}\n}`).join(",\n") +
          "];";
        const outcomes: TestOutcome[] = [];
        let factories: (() => Promise<void>)[] = [];
        try {
          factories = new Function("expect", "console", body)(expect, sandboxConsole);
        } catch (error) {
          // Syntax or top-level runtime error: every unit test fails with it.
          response.error = errorInfo(error);
        }
        for (const [index, test] of unitTests.entries()) {
          if (!factories[index]) {
            outcomes.push({
              id: test.id,
              name: test.name,
              passed: false,
              message: response.error?.message ?? "Not run",
            });
            continue;
          }
          try {
            await factories[index]();
            outcomes.push({ id: test.id, name: test.name, passed: true });
          } catch (error) {
            const e = error as { message?: string; expected?: string; actual?: string };
            outcomes.push({
              id: test.id,
              name: test.name,
              passed: false,
              message: e?.message ?? String(error),
              ...(e?.expected !== undefined ? { expected: e.expected } : {}),
              ...(e?.actual !== undefined ? { actual: e.actual } : {}),
            });
          }
        }
        for (const test of request.tests.filter((t) => t.kind === "static")) {
          try {
            new Function("expect", "source", test.code)(expect, request.source ?? request.code);
            outcomes.push({ id: test.id, name: test.name, passed: true });
          } catch (error) {
            outcomes.push({
              id: test.id,
              name: test.name,
              passed: false,
              message: (error as Error)?.message ?? String(error),
            });
          }
        }
        response.tests = outcomes;
      }
    } catch (error) {
      response.error = errorInfo(error);
    }
    response.durationMs = Math.round(performance.now() - started);
    scope.postMessage(response);
  };
}
