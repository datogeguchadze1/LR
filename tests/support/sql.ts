import { PGlite } from "@electric-sql/pglite";
import { createSqlRunner } from "@/features/runner/sql-harness";
import type { RunResponse, TestSpec } from "@/features/runner/worker-main";

/** Runs SQL the way src/features/runner/sql-sandbox.ts does, but in Node.js. */

let runner: Promise<ReturnType<typeof createSqlRunner>> | null = null;

async function load() {
  const db = new PGlite();
  await db.waitReady;
  return createSqlRunner(db);
}

/** For beforeAll: starting PostgreSQL takes longer than one test should. */
export async function startSql() {
  await (runner ??= load());
}

export async function runSql(code: string, tests?: TestSpec[]): Promise<RunResponse> {
  const run = await (runner ??= load());
  return run({ code, tests });
}
