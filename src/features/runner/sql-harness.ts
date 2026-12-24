import { createExpect } from "./expect";
import { SHOP_DATABASE } from "./sql-database";
import type { ConsoleEntry, RunResponse, TestOutcome, TestSpec } from "./worker-main";

/**
 * Runs SQL programs on PGlite, which is PostgreSQL compiled to WebAssembly.
 * scripts/copy-vendor.mjs bundles this file for the worker of sql-sandbox.ts.
 *
 * Like psql, a program is executed statement by statement, and each one is a
 * transaction of its own unless the program begins one. The first error ends
 * the program. Inside an open transaction, it goes on at the next COMMIT or
 * ROLLBACK, so that lessons can show what is left afterwards.
 *
 * Tests are JavaScript. Before each test, the database is reset and the program
 * runs again. Tests can use `rows` and `columns` (the last result), `results`,
 * `query(sql)`, `errorOf(sql)`, and `rerun(sql)`: it changes the sample data
 * first and then runs the program, which catches hard-coded answers.
 */

type Field = { name: string; dataTypeID: number };
type Result = { rows: unknown[][]; fields: Field[]; command?: string; rowCount?: number };
type Options = {
  rowMode: "array";
  parsers: Record<number, (value: string) => unknown>;
  onNotice: (notice: { severity?: string; message?: string }) => void;
};
export type SqlDatabase = { exec: (sql: string, options?: Options) => Promise<unknown> };

type Value = string | number | boolean | null | object;
type StatementResult = {
  command: string;
  columns: string[];
  rows: Record<string, Value>[];
  rowCount: number;
};
type ProgramError = { message: string; line: number; code?: string; traceback: string };
type ProgramRun = { results: StatementResult[]; entries: ConsoleEntry[]; error?: ProgramError };

const MAX_ROWS = 100;
const MAX_ENTRIES = 200;
const MAX_CELL = 200;

const BOOL = 16;
const NUMBERS = new Set([20, 21, 23, 26, 700, 701, 1700]);
const JSON_TYPES = new Set([114, 3802]);

/** Values stay the text that PostgreSQL sends: dates and decimals would change on the way through JavaScript. */
const RAW = new Proxy({} as Options["parsers"], { get: () => (value: string) => value });

const RESET = `
do $$
declare name text;
begin
  for name in select nspname from pg_namespace
    where nspname !~ '^pg_' and nspname <> 'information_schema' loop
    execute format('drop schema %I cascade', name);
  end loop;
  for name in select rolname from pg_roles where rolname !~ '^pg_' and rolname <> 'postgres' loop
    execute format('drop owned by %I cascade', name);
    execute format('drop role %I', name);
  end loop;
end $$;
create schema public;
`;

/** Cuts a program into statements. Semicolons in texts, quoted names, comments and $$ bodies do not count. */
export function splitStatements(program: string): { sql: string; start: number }[] {
  const token =
    /--[^\n]*|\/\*|(?<![\w$])[eE]'(?:[^'\\]|\\[\s\S]|'')*(?:'|$)|'(?:[^']|'')*(?:'|$)|"(?:[^"]|"")*(?:"|$)|(?<![\w$])\$([A-Za-z_]\w*)?\$|;/g;
  const statements: { sql: string; start: number }[] = [];
  // Where the first word of the current statement is, after leading comments.
  let start = -1;
  let last = 0;
  const wordsUntil = (end: number) => {
    const word = program.slice(last, end).search(/\S/);
    if (start < 0 && word >= 0) start = last + word;
  };
  const finish = (end: number) => {
    if (start >= 0) statements.push({ sql: program.slice(start, end), start });
    start = -1;
  };
  for (let match = token.exec(program); match; match = token.exec(program)) {
    wordsUntil(match.index);
    const [text, tag] = match;
    if (text === ";") {
      finish(match.index + 1);
    } else if (text === "/*") {
      // Comments can be nested in PostgreSQL.
      const edge = /\/\*|\*\//g;
      edge.lastIndex = token.lastIndex;
      let depth = 1;
      while (depth > 0) {
        const next = edge.exec(program);
        if (!next) break;
        depth += next[0] === "/*" ? 1 : -1;
      }
      token.lastIndex = depth > 0 ? program.length : edge.lastIndex;
    } else if (!text.startsWith("--")) {
      if (start < 0) start = match.index;
      if (text.startsWith("$")) {
        const close = program.indexOf(`$${tag ?? ""}$`, token.lastIndex);
        token.lastIndex = close < 0 ? program.length : close + text.length;
      }
    }
    last = token.lastIndex;
    if (last >= program.length) break;
  }
  wordsUntil(program.length);
  finish(program.length);
  return statements;
}

/** The program without comments, in lower case and with single spaces, for tests that look at the code. */
function plainText(program: string) {
  return program
    .replace(/'(?:[^']|'')*'|--[^\n]*|\/\*[\s\S]*?\*\//g, (part) => (part.startsWith("'") ? part : " "))
    .replace(/\s+/g, " ")
    .toLowerCase()
    .trim();
}

/** "CREATE TABLE", "INSERT 3" and similar, as psql shows them. */
function summary(sql: string, { command = "", rowCount }: Result) {
  if (["INSERT", "UPDATE", "DELETE", "MERGE"].includes(command)) return `${command} ${rowCount ?? 0}`;
  if (!["CREATE", "ALTER", "DROP"].includes(command)) return command;
  const words = /^\w+\s+(?:or\s+replace\s+|global\s+|local\s+|temp(?:orary)?\s+|unlogged\s+|unique\s+)*/i;
  const kind = /^(?:materialized\s+view|\w+)/i.exec(sql.replace(words, ""))?.[0] ?? "";
  return `${command} ${kind.toUpperCase()}`.trim();
}

/** A result as a table of text. Numbers stand on the right, a missing value is shown as NULL. */
export function formatTable(fields: Field[], rows: unknown[][]): string {
  const shown = rows.slice(0, MAX_ROWS).map((row) =>
    row.map((value, i) => {
      if (value === null) return "NULL";
      const text = String(value);
      if (fields[i].dataTypeID === BOOL) return text === "t" ? "true" : "false";
      const flat = text.replaceAll("\n", " ");
      return flat.length > MAX_CELL ? `${flat.slice(0, MAX_CELL)}...` : flat;
    }),
  );
  const length = (text: string) => [...text].length;
  const widths = fields.map((f, i) => Math.max(length(f.name), ...shown.map((row) => length(row[i]))));
  const line = (cells: string[], right: (i: number) => boolean) =>
    cells
      .map((cell, i) => {
        const space = " ".repeat(widths[i] - length(cell));
        return right(i) ? space + cell : cell + space;
      })
      .join(" | ")
      .trimEnd();
  const isNumber = (i: number) => NUMBERS.has(fields[i].dataTypeID);
  return [
    line(
      fields.map((f) => f.name),
      isNumber,
    ),
    widths.map((w) => "-".repeat(w)).join("-+-"),
    ...shown.map((row) => line(row, isNumber)),
    `(${rows.length} ${rows.length === 1 ? "row" : "rows"}${rows.length > MAX_ROWS ? `, the first ${MAX_ROWS} are shown` : ""})`,
  ].join("\n");
}

function toValue(value: unknown, type: number): Value {
  if (value === null) return null;
  const text = String(value);
  if (type === BOOL) return text === "t";
  if (NUMBERS.has(type)) return Number(text);
  if (JSON_TYPES.has(type)) return JSON.parse(text) as Value;
  return text;
}

const toStatementResult = (result: Result): StatementResult => ({
  command: result.command ?? "",
  columns: result.fields.map((f) => f.name),
  rows: result.rows.map((row) =>
    Object.fromEntries(row.map((v, i) => [result.fields[i].name, toValue(v, result.fields[i].dataTypeID)])),
  ),
  rowCount: result.rowCount ?? result.rows.length,
});

type PostgresError = {
  severity: string;
  message: string;
  code?: string;
  position?: string;
  detail?: string;
  hint?: string;
};
const isPostgresError = (error: unknown): error is PostgresError =>
  error instanceof Error && typeof (error as { severity?: unknown }).severity === "string";

export function createSqlRunner(db: SqlDatabase) {
  const { expect } = createExpect();

  async function execute(sql: string, onNotice: Options["onNotice"] = () => {}): Promise<Result[]> {
    return (await db.exec(sql, { rowMode: "array", parsers: RAW, onNotice })) as Result[];
  }

  async function reset(change?: string) {
    await execute("rollback");
    await execute("discard all");
    await execute(RESET + SHOP_DATABASE);
    if (change) for (const { sql } of splitStatements(change)) await execute(sql);
  }

  async function runProgram(program: string): Promise<ProgramRun> {
    const run: ProgramRun = { results: [], entries: [] };
    const show = (entry: ConsoleEntry) => {
      if (run.entries.length < MAX_ENTRIES) run.entries.push(entry);
    };
    let open = false;
    for (const { sql, start } of splitStatements(program)) {
      const ends = /^(?:commit|rollback|end|abort)\b/i.test(sql);
      if (run.error) {
        // Only the end of the open transaction is still executed.
        if (!open) break;
        if (!ends) continue;
        show({ level: "error", text: run.error.traceback });
        run.error = undefined;
      }
      try {
        const results = await execute(sql, ({ severity, message }) =>
          show({ level: severity === "WARNING" ? "warn" : "info", text: `${severity}: ${message}` }),
        );
        for (const result of results) {
          run.results.push(toStatementResult(result));
          if (result.fields.length) {
            show({ level: "log", text: formatTable(result.fields, result.rows), table: true });
          }
          if (
            !result.fields.length ||
            (result.command !== "SELECT" && summary(sql, result) !== result.command)
          ) {
            show({ level: "info", text: summary(sql, result) });
          }
        }
        if (/^(?:begin|start\s+transaction)\b/i.test(sql)) open = true;
        else if (ends && !/^rollback\s+(?:(?:work|transaction)\s+)?to\b/i.test(sql)) open = false;
      } catch (error) {
        if (!isPostgresError(error)) throw error;
        const offset = error.position ? [...sql].slice(0, Number(error.position) - 1).join("").length : 0;
        const line = program.slice(0, start + offset).split("\n").length;
        const extra = [error.detail && `Detail: ${error.detail}`, error.hint && `Hint: ${error.hint}`];
        run.error = {
          message: error.message,
          line,
          code: error.code,
          traceback: [`Line ${line}: ${error.message}`, ...extra.filter(Boolean)].join("\n"),
        };
      }
    }
    return run;
  }

  /** Everything a test can use. */
  function testScope(program: string, run: ProgramRun) {
    const last = (results: StatementResult[]) => results.findLast((r) => r.columns.length > 0);
    const describe = ({ results, error }: ProgramRun) => ({
      results,
      rows: last(results)?.rows ?? [],
      columns: last(results)?.columns ?? [],
      error,
    });
    return {
      ...describe(run),
      expect,
      source: program,
      plain: plainText(program),
      query: async (sql: string) => toStatementResult((await execute(sql)).at(-1)!).rows,
      errorOf: async (sql: string) => {
        try {
          for (const statement of splitStatements(sql)) await execute(statement.sql);
          return null;
        } catch (error) {
          if (!isPostgresError(error)) throw error;
          return { code: error.code, message: error.message };
        }
      },
      rerun: async (change: string) => {
        await reset(change);
        const again = await runProgram(program);
        if (again.error) throw new Error(again.error.message);
        return describe(again);
      },
    };
  }

  async function runTest(program: string, test: TestSpec): Promise<TestOutcome> {
    const { id, name } = test;
    try {
      await reset();
      const run = await runProgram(program);
      if (run.error && test.kind !== "static") throw new Error(run.error.message);
      const scope = testScope(program, run);
      const body = `return (async () => {\n${test.code}\n})();`;
      await new Function(...Object.keys(scope), body)(...Object.values(scope));
      return { id, name, passed: true };
    } catch (error) {
      if (error instanceof WebAssembly.RuntimeError) throw error;
      const { message, expected, actual } = error as Error & { expected?: string; actual?: string };
      return {
        id,
        name,
        passed: false,
        message: message ?? String(error),
        ...(expected !== undefined ? { expected } : {}),
        ...(actual !== undefined ? { actual } : {}),
      };
    }
  }

  return async function run(request: { code: string; tests?: TestSpec[] }): Promise<RunResponse> {
    await reset();
    const started = performance.now();
    const { entries, error } = await runProgram(request.code);
    const durationMs = Math.round(performance.now() - started);
    const outcomes: TestOutcome[] = [];
    for (const test of request.tests ?? []) outcomes.push(await runTest(request.code, test));
    return {
      console: entries,
      durationMs,
      ...(error
        ? { error: { name: "Error", message: error.message, line: error.line, traceback: error.traceback } }
        : {}),
      ...(request.tests ? { tests: outcomes } : {}),
    };
  };
}
