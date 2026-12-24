import { beforeAll, describe, expect, it } from "vitest";
import { splitStatements } from "@/features/runner/sql-harness";
import { runSql, startSql } from "../support/sql";

const texts = async (code: string) => (await runSql(code)).console.map((e) => e.text);
const test = (code: string, kind: "unit" | "static" = "unit") => ({ id: "t", name: "t", kind, code });

describe("splitStatements", () => {
  const split = (code: string) => splitStatements(code).map((s) => s.sql);

  it("cuts at semicolons outside of texts, names, comments and bodies", () => {
    expect(split("select 1; select 2")).toEqual(["select 1;", "select 2"]);
    expect(split(`select 'a;b''c;', "x;y", E'\\';' ; select 2;`)).toHaveLength(2);
    expect(split("select 1 -- no; end\n, 2; /* a; /* b; */ c; */ select 3;")).toEqual([
      "select 1 -- no; end\n, 2;",
      "select 3;",
    ]);
    expect(split("do $$ begin perform 1; end $$; select $a$ ; $$ ; $a$;")).toHaveLength(2);
  });

  it("ignores empty statements and trailing comments", () => {
    expect(split(";; \n -- only a comment\n")).toEqual([]);
    expect(split("select 1;\n-- the end")).toEqual(["select 1;"]);
    expect(split("")).toEqual([]);
  });

  it("knows where a statement starts", () => {
    const code = "-- first\nselect 1;\n\n/* second */ select 2;";
    expect(splitStatements(code).map((s) => code.slice(s.start, s.start + 8))).toEqual([
      "select 1",
      "select 2",
    ]);
  });
});

describe("running SQL", () => {
  beforeAll(startSql, 60_000);

  it("prints results as tables, with numbers on the right", async () => {
    expect(
      await texts("select name, price, category_id from products where id in (1, 10) order by id"),
    ).toEqual([
      "name      | price | category_id\n----------+-------+------------\nGreen Tea |  8.50 |           1\nPostcard  |  1.50 |        NULL\n(2 rows)",
    ]);
  });

  it("keeps dates, booleans and columns with the same name", async () => {
    expect(await texts("select date '2026-01-05' as d, true as yes, 1 as a, 2 as a")).toEqual([
      "d          | yes  | a | a\n-----------+------+---+--\n2026-01-05 | true | 1 | 2\n(1 row)",
    ]);
  });

  it("names what other statements did", async () => {
    expect(
      await texts(
        "create table t (id int); create unique index i on t (id); insert into t values (1), (2); update t set id = 5 where id = 2 returning id; delete from t; drop table t;",
      ),
    ).toEqual([
      "CREATE TABLE",
      "CREATE INDEX",
      "INSERT 2",
      "id\n--\n 5\n(1 row)",
      "UPDATE 1",
      "DELETE 2",
      "DROP TABLE",
    ]);
  });

  it("shows notices", async () => {
    expect(await texts("drop table if exists nothing")).toEqual([
      'NOTICE: table "nothing" does not exist, skipping',
      "DROP TABLE",
    ]);
  });

  it("stops at an error, keeps the results before it and knows the line", async () => {
    const result = await runSql("select 1 as a;\n\nselect name,\n  prise\nfrom products;\nselect 2;");
    expect(result.console).toHaveLength(1);
    expect(result.error?.line).toBe(4);
    expect(result.error?.traceback).toContain('Line 4: column "prise" does not exist');
  });

  it("continues at the end of a transaction after an error in it", async () => {
    const code =
      "begin;\nupdate products set stock = 1 where id = 1;\nupdate products set stock = -1 where id = 2;\nselect 'skipped';\ncommit;\nselect stock from products where id = 1;";
    const { console: entries, error } = await runSql(code);
    expect(error).toBeUndefined();
    expect(entries.map((e) => e.text.split("\n")[0])).toEqual([
      "BEGIN",
      "UPDATE 1",
      expect.stringContaining("Line 3: new row"),
      "ROLLBACK",
      "stock",
    ]);
    expect(entries.at(-1)?.text).toContain("40");
  });

  it("starts every run with the same data", async () => {
    await runSql(
      "delete from order_items; create schema other; create table other.x (); create role guest; set search_path = other; begin;",
    );
    const result = await runSql(
      "create schema other; create role guest; insert into customers (name) values ('New') returning id; select count(*) from order_items;",
    );
    expect(result.error).toBeUndefined();
    expect(result.console.map((e) => e.text).join()).toMatch(/ 8\n[\s\S]* 15\n/);
  });

  it("gives tests the last result, queries and a rerun on changed data", async () => {
    const code = "select count(*) as n, sum(price) as total from products -- All\nwhere category_id = 1;";
    const result = await runSql(code, [
      test(`expect(rows).toEqual([{ n: 3, total: 24.3 }]); expect(columns).toEqual(["n", "total"]);`),
      test(`const again = await rerun("delete from order_items; delete from products where id = 1");
        expect(again.rows[0].n).toBe(2);`),
      test(`expect((await query("select count(*) as n from products"))[0].n).toBe(10);`),
      test(`expect((await errorOf("insert into categories (name) values ('Tea')")).code).toBe("23505");
        expect(await errorOf("select 1")).toBeNull();`),
      test(`expect(plain).toContain("from products where"); expect(source).toContain("-- All");`, "static"),
      test(`expect(rows[0].n).toBe(4);`),
    ]);
    expect(result.tests?.map((t) => t.passed)).toEqual([true, true, true, true, true, false]);
    expect(result.tests?.at(-1)).toMatchObject({ expected: "4", actual: "3" });
  });

  it("fails every test if the program has an error", async () => {
    const result = await runSql("selekt 1", [test("expect(1).toBe(1);")]);
    expect(result.tests?.[0]).toMatchObject({ passed: false, message: 'syntax error at or near "selekt"' });
  });
});
