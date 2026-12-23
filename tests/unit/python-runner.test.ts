import { beforeAll, describe, expect, it } from "vitest";
import { runPython, startPython } from "../support/python";

const test = (code: string, kind: "unit" | "static" = "unit") => ({ id: code, name: code, kind, code });
const text = async (code: string) => (await runPython(code)).console.map((e) => e.text).join("|");

beforeAll(startPython, 60_000);

describe("Python runner", () => {
  it("keeps print output and errors apart", async () => {
    const result = await runPython('import sys\nprint("a")\nprint("b", 2)\nprint("oops", file=sys.stderr)');
    expect(result.error).toBeUndefined();
    expect(result.console).toEqual([
      { level: "log", text: "a\nb 2" },
      { level: "error", text: "oops" },
    ]);
  });

  it("reports an exception with its line and a traceback of the program only", async () => {
    const { error } = await runPython("def f(x):\n    return 1 / x\n\nf(0)");
    expect(error).toMatchObject({ name: "ZeroDivisionError", line: 2 });
    expect(error?.traceback).toMatch(/^Traceback \(most recent call last\):\n {2}File "main.py", line 4/);
    expect(error?.traceback).toContain("return 1 / x");
    expect(error?.traceback).not.toContain("harness");
  });

  it("reports syntax errors", async () => {
    const { error } = await runPython("x = 1\nif x\n    print(x)");
    expect(error).toMatchObject({ name: "SyntaxError", line: 2 });
    expect(error?.traceback).not.toContain("harness");
  });

  it("gives every run a clean state", async () => {
    await runPython('import builtins\nx = 1\nbuiltins.len = None\nopen("a.txt", "w").write("hi")');
    expect(await text('import os\nprint("x" in globals(), os.listdir(), len([1]))')).toBe(
      "False ['main.py'] 1",
    );
  });

  it("runs programs with several files and keeps the line numbers of the editor", async () => {
    const code = (n: number) =>
      `# file: shapes.py\ndef area(w, h):\n    return w * h * ${n}\n\n# file: main.py\nfrom shapes import area\nprint(area(2, 3), __name__)\narea(None, None)`;
    for (const n of [1, 2]) {
      const result = await runPython(code(n));
      expect(result.console[0].text).toBe(`${6 * n} __main__`);
      expect(result.error).toMatchObject({ name: "TypeError", line: 3 });
      expect(result.error?.traceback).toContain('File "main.py", line 8');
      expect(result.error?.traceback).toContain('File "shapes.py", line 3');
    }
  });

  it("runs asyncio programs", async () => {
    const code = `import asyncio
async def work(name, delay):
    await asyncio.sleep(delay)
    print(name)
    return name
async def main():
    print(await asyncio.gather(work("slow", 0.06), work("fast", 0.02)))
    try:
        async with asyncio.timeout(0.02):
            await work("never", 1)
    except TimeoutError:
        print("timeout")
    print(await asyncio.to_thread(len, "abc"))
asyncio.run(main())`;
    expect(await text(code)).toBe("fast\nslow\n['slow', 'fast']\ntimeout\n3");
  });

  it("supports dataclasses, recursion errors, exit and refuses input", async () => {
    expect(
      await text("from dataclasses import dataclass\n@dataclass\nclass P:\n    x: int = 1\nprint(P())"),
    ).toBe("P(x=1)");
    expect((await runPython("def f():\n    f()\nf()")).error?.name).toBe("RecursionError");
    expect((await runPython("import sys\nsys.exit(1)")).error).toBeUndefined();
    expect((await runPython('input("Name: ")')).error?.name).toBe("EOFError");
  });

  it("limits the output", async () => {
    const result = await runPython('for i in range(100000):\n    print("0123456789")');
    expect(result.console[0].text.length).toBeLessThanOrEqual(40_000);
  });

  it("reports the outcome of tests", async () => {
    const code = 'def add(a, b):\n    return a + b\n\nprint("ready")';
    const { tests } = await runPython(code, [
      test("expect_equal(add(1, 2), 3)"),
      test("expect_equal(add(1, 2), 4)"),
      test("assert add(1, 1) == 3"),
      test('expect_equal(printed, "ready\\n")'),
      test('with expect_raises(TypeError):\n    add(1, "a")'),
      test("with expect_raises(TypeError):\n    add(1, 2)"),
      test("add()"),
      test("expect_equal(add(1, 0), True)"),
      test("expect_close(add(0.1, 0.2), 0.3)"),
      test('assert "return" in source and ast.parse(source).body', "static"),
      test("main.add = lambda a, b: 0\nexpect_equal(main.add(1, 2), 0)"),
    ]);
    expect(tests?.map((t) => t.passed)).toEqual([
      true,
      false,
      false,
      true,
      true,
      false,
      false,
      false,
      true,
      true,
      true,
    ]);
    expect(tests?.[1]).toMatchObject({ expected: "4", actual: "3" });
    expect(tests?.[2].message).toBe("Not true: add(1, 1) == 3");
    expect(tests?.[6].message).toMatch(/^TypeError: add\(\) missing 2/);
  });

  it("reports an AssertionError raised by a library", async () => {
    const { tests } = await runPython("x = 1", [
      test("from unittest.mock import Mock\nsend = Mock()\nsend.assert_called_once_with(1)"),
      test("def check():\n    assert main.x == 2\ncheck()"),
    ]);
    expect(tests?.[0]).toMatchObject({
      passed: false,
      message: expect.stringContaining("to be called once"),
    });
    expect(tests?.[1]).toMatchObject({ passed: false, message: "Not true: main.x == 2" });
  });

  it("fails every unit test when the program does not run", async () => {
    const { tests } = await runPython("x = = 1", [test("assert True"), test("assert source", "static")]);
    expect(tests?.map((t) => t.passed)).toEqual([false, true]);
    expect(tests?.[0].message).toContain("SyntaxError");
  });

  it("loads NumPy and pandas", { timeout: 60_000 }, async () => {
    const code =
      'import numpy as np\nimport pandas as pd\na = np.array([1, 2])\nd = pd.DataFrame({"x": [1, 2]})\nprint(a * 2)';
    const result = await runPython(code, [
      test("expect_equal(a, np.array([1, 2]))"),
      test("expect_equal(a, np.array([1, 3]))"),
      test('expect_equal(d, pd.DataFrame({"x": [1, 2]}))'),
      test('expect_equal(d["x"].sum(), 3)'),
      test('expect_equal(d["x"], pd.Series([1, 3]))'),
      test("expect_equal(a.sum(), 3)"),
      test("expect_close(a / 3, np.array([0.3333333, 0.6666667]))"),
      test("expect_close(a, np.array([1, 2.1]))"),
      test("expect_close(a, np.array([[1, 2]]))"),
      test("expect_close(a, 1)"),
    ]);
    expect(result.console[0].text).toBe("[2 4]");
    expect(result.tests?.map((t) => t.passed)).toEqual([
      true,
      false,
      true,
      true,
      false,
      true,
      true,
      false,
      false,
      false,
    ]);
  });
});
