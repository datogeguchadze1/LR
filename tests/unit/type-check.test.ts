import { beforeAll, describe, expect, it } from "vitest";
import {
  describeDiagnostic,
  moduleSource,
  runTypeTest,
  stripExports,
  typeTestSource,
} from "@/features/runner/type-check";
import { compileInNode } from "../support/typescript";

const check = (code: string, test: string) =>
  runTypeTest(compileInNode, code, { id: "1", name: "types", kind: "types", code: test });

describe("type tests", () => {
  // The first run loads the compiler, which takes several seconds on a busy computer.
  beforeAll(async () => {
    await check("", "");
  }, 60_000);

  const add = "function add(a: number, b: number): number {\n  return a + b;\n}";

  it("passes when the types match", async () => {
    expect(await check(add, "type _ = Expect<Equal<ReturnType<typeof add>, number>>;")).toEqual({
      id: "1",
      name: "types",
      passed: true,
    });
  });

  it("fails when the types differ, and any is not equal to a real type", async () => {
    const test = "type _ = Expect<Equal<ReturnType<typeof add>, string>>;";
    expect((await check(add, test)).passed).toBe(false);
    const anyAdd = "function add(a: any, b: any): any { return a + b; }";
    expect((await check(anyAdd, "type _ = Expect<Equal<ReturnType<typeof add>, number>>;")).passed).toBe(
      false,
    );
  });

  it("names the line that should have been rejected", async () => {
    const test = '// @ts-expect-error\nadd("1", 2);';
    expect((await check(add, test)).passed).toBe(true);
    const loose = await check("function add(a: any, b: any) { return a + b; }", test);
    expect(loose.passed).toBe(false);
    expect(loose.message).toContain('add("1", 2);');
  });

  it("reports an error in the student's own code first, with its line", async () => {
    const outcome = await check(`${add}\nconst n: number = "x";`, "type _ = Expect<true>;");
    expect(outcome.passed).toBe(false);
    expect(outcome.message).toBe("Line 4: Type 'string' is not assignable to type 'number'. (TS2322)");
  });

  it("does not confuse the student's names with globals or the helpers", async () => {
    const code = 'type Equal = "mine";\ninterface Event { own: Equal }\nconst name: Event = { own: "mine" };';
    expect((await check(code, "type _ = Expect<Equal<typeof name.own, 'mine'>>;")).passed).toBe(true);
  });

  it("keeps the code where the line numbers expect it", () => {
    expect(typeTestSource(add, "x").startsWith(add)).toBe(true);
    expect(describeDiagnostic("a\nb", { code: 1, start: 2, messageText: { messageText: "m" } })).toBe(
      "Line 2: m (TS1)",
    );
  });
});

describe("compiled code", () => {
  it("runs as a function body, also with exports and type errors", async () => {
    const source = moduleSource("export const n: string = 1;\nexport function f(): number { return 2; }");
    const { js, diagnostics } = await compileInNode(source);
    expect(diagnostics).toHaveLength(1);
    expect(new Function(`${stripExports(js)}\nreturn [n, f()];`)()).toEqual([1, 2]);
  });
});
