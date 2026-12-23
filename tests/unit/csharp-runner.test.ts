import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { sourceHash } from "../../scripts/csharp-source-hash.mjs";
import { runCSharp, startCSharp } from "../support/csharp";

const test = (code: string, kind: "unit" | "static" = "unit") => ({ id: code, name: code, kind, code });
const text = async (code: string) =>
  (await runCSharp(code)).console.flatMap((e) => (e.level === "log" ? [e.text] : [])).join("|");
const passed = async (code: string, tests: ReturnType<typeof test>[]) =>
  (await runCSharp(code, tests)).tests?.map((t) => t.passed);

beforeAll(startCSharp, 90_000);

describe("C# runner", { timeout: 30_000 }, () => {
  it("is built from the current source", () => {
    const built = readFileSync("runner/csharp/dist/source.txt", "utf8").trim();
    expect(built, "Run node scripts/build-csharp.mjs").toBe(sourceHash());
  });

  it("keeps output and errors apart", async () => {
    const result = await runCSharp(
      'Console.WriteLine("a");\nConsole.Error.WriteLine("oops");\nConsole.Write("b");',
    );
    expect(result.error).toBeUndefined();
    expect(result.console).toEqual([
      { level: "log", text: "a" },
      { level: "error", text: "oops" },
      { level: "log", text: "b" },
    ]);
  });

  it("reports an exception with its line and the methods of the program only", async () => {
    const { error } = await runCSharp(
      "int Divide(int a, int b)\n{\n    return a / b;\n}\nConsole.WriteLine(Divide(1, 0));",
    );
    expect(error).toMatchObject({ name: "DivideByZeroException", line: 3 });
    expect(error?.traceback).toBe(
      "Unhandled exception. System.DivideByZeroException: Attempted to divide by zero.\n" +
        "   at Program.Divide(Int32 a, Int32 b) in Program.cs:line 3\n" +
        "   at Program.Main(String[] args) in Program.cs:line 5",
    );
  });

  it("reports exceptions of async methods", async () => {
    const { error } = await runCSharp(
      'await Go();\nasync Task Go()\n{\n    await Task.Delay(5);\n    throw new InvalidOperationException("no");\n}',
    );
    expect(error).toMatchObject({ name: "InvalidOperationException", message: "no", line: 5 });
    expect(error?.traceback).toContain("at Program.Go() in Program.cs:line 5");
  });

  it("reports compiler errors and warnings", async () => {
    const { error } = await runCSharp('int x = "text";\nConsole.WriteLine(y);');
    expect(error).toMatchObject({ name: "CS0029", line: 1 });
    expect(error?.traceback).toContain("Program.cs(2,19): error CS0103");
    const warned = await runCSharp(
      "string? s = null;\nConsole.WriteLine(s?.Length);\nConsole.WriteLine(s!.Length);",
    );
    expect(warned.error?.name).toBe("NullReferenceException");
    const { console } = await runCSharp(
      "string? s = Console.ReadLine();\nConsole.WriteLine(s.Length);\n// input: Nino",
    );
    expect(console).toEqual([
      { level: "warn", text: "Program.cs(2,19): warning CS8602: Dereference of a possibly null reference." },
      { level: "log", text: "4" },
    ]);
  });

  it("gives every run a clean state", async () => {
    await runCSharp(
      'File.WriteAllText("a.txt", "x"); Counter.N++; static class Counter { public static int N; }',
    );
    expect(
      await text(
        'Console.WriteLine($"{Directory.GetFiles(".").Length} {Counter.N}"); static class Counter { public static int N; }',
      ),
    ).toBe("0 0");
  });

  it("runs programs with several files and keeps the line numbers of the editor", async () => {
    const files = (body: string) =>
      `// file: Program.cs\nusing Shop;\nConsole.WriteLine(new Item("tea").Name);\n// file: Item.cs\nnamespace Shop;\npublic record Item(string Name)${body}`;
    expect(await text(files(";"))).toBe("tea");
    const { error } = await runCSharp(files(" { int x = true; }"));
    expect(error).toMatchObject({ name: "CS0029", line: 6 });
    expect(error?.traceback).toContain("Item.cs(6,");
  });

  it("tests functions, classes and output", async () => {
    const code =
      'Console.WriteLine("hi");\nint Add(int a, int b) => a + b;\nclass Box { public List<int> L => [1, 2]; }';
    expect(
      await passed(code, [
        test("ExpectEqual(Add(1, 2), 3);"),
        test('ExpectEqual(Output, "hi");'),
        test("ExpectEqual(new Box().L, new[] { 1, 2 });"),
        test("ExpectEqual(new Box().L, new[] { 2, 1 });"),
        test("ExpectEqual((1, 2.0m), (1, 2));"),
        test("ExpectClose(0.1 + 0.2, 0.3);"),
        test('ExpectThrows<FormatException>(() => int.Parse("x"));'),
        test('ExpectThrows<ArgumentException>(() => int.Parse("x"));'),
        test('ExpectTrue(HasNode("ForStatement"));', "static"),
        test('ExpectTrue(HasNode("ClassDeclaration"));', "static"),
      ]),
    ).toEqual([true, true, true, false, true, true, true, false, false, true]);
  });

  it("still counts the other tests when a method is missing", async () => {
    const result = await runCSharp("int Add(int a, int b)\n{\n    return a + b;\n}", [
      test("ExpectEqual(Add(1, 2), 3);"),
      test("ExpectEqual(Sub(1, 2), -1);"),
    ]);
    expect(result.tests?.map((t) => t.passed)).toEqual([true, false]);
    expect(result.tests?.[1].message).toBe("The name 'Sub' does not exist in the current context");
    expect(result.console).toEqual([]);
  });

  it("starts a program again with input", async () => {
    const code =
      'Console.Write("n? ");\nint n = int.Parse(Console.ReadLine()!);\nConsole.WriteLine(Twice(n));\nint Twice(int x) => x * 2;';
    const result = await runCSharp(code, [
      test('ExpectEqual(await RunWith("4"), "n? 8");'),
      test('ExpectEqual(await RunWith("5"), "n? 10");'),
    ]);
    expect(result.tests?.map((t) => t.passed)).toEqual([true, true]);
    expect(result.console).toEqual([{ level: "log", text: "n? 8" }]);
  });

  it("fails the tests of a program that throws", async () => {
    const result = await runCSharp('throw new Exception("no");', [test("ExpectTrue(true);")]);
    expect(result.tests).toEqual([
      expect.objectContaining({ passed: false, message: "Exception: no (line 1)" }),
    ]);
  });
});
