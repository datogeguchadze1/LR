import { beforeAll } from "vitest";
import { checkContent } from "./language-content";
import { runSql, startSql } from "./sql";

/** The lessons are divided among several test files, which run at the same time. */
export function checkSqlContent(shard: number, shards: number) {
  beforeAll(startSql, 60_000);
  checkContent({ name: "sql", run: runSql, error: /-- error\b/ }, shard, shards);
}
