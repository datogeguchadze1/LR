// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { transformModule } from "@/features/runner/react-transform";
import { runReact } from "../support/react";

const test = (code: string, name = "test") => ({ id: name, name, kind: "unit" as const, code });

const COUNTER = `import { useState } from "react";

export default function App({ start = 0 }) {
  const [count, setCount] = useState(start);
  return <button onClick={() => setCount(count + 1)}>Clicked {count}</button>;
}`;

describe("React runner", () => {
  it("renders components and reacts to events", async () => {
    const result = await runReact(COUNTER, [
      test(
        `render(<App start={4} />);
         const button = screen.getByRole("button");
         fireEvent.click(button);
         expect(button.textContent).toBe("Clicked 5");
         await userEvent.click(button);
         expect(button.textContent).toBe("Clicked 6");`,
        "click",
      ),
      test(`render(<App />); expect(screen.getAllByRole("button")).toHaveLength(1);`, "clean page"),
      test(`render(<App />); expect(screen.getByRole("button").textContent).toBe("no");`, "fails"),
    ]);
    expect(result.error).toBeUndefined();
    expect(result.hasApp).toBe(true);
    expect(result.tests?.map((t) => t.passed)).toEqual([true, true, false]);
    expect(result.tests?.[2].message).toContain('"Clicked 0"');
  });

  it("shows short messages when an element is missing", async () => {
    const result = await runReact(COUNTER, [test(`render(<App />); screen.getByText("missing");`)]);
    expect(result.tests?.[0].passed).toBe(false);
    expect(result.tests?.[0].message).toContain("missing");
    expect(result.tests?.[0].message).not.toContain("<body>");
  });

  it("simulates the focus, because browsers refuse it in a hidden frame", async () => {
    const code = `function App() {
      return <><input aria-label="a" autoFocus onBlur={() => console.log("left a")} /><input aria-label="b" onFocus={() => console.log("in b")} /><p>text</p></>;
    }`;
    const result = await runReact(code, [
      test(
        `render(<App />);
         expect(document.activeElement).toBe(screen.getByLabelText("a"));
         await userEvent.tab();
         expect(document.activeElement).toBe(screen.getByLabelText("b"));
         await userEvent.keyboard("hi");
         expect(screen.getByLabelText("b").value).toBe("hi");
         expect(logs.map((l) => l.text)).toEqual(["left a", "in b"]);
         act(() => screen.getByText("text").focus());
         expect(document.activeElement).toBe(screen.getByLabelText("b"));
         act(() => screen.getByLabelText("b").blur());
         expect(document.activeElement).toBe(document.body);`,
      ),
    ]);
    expect(result.tests?.map((t) => t.message)).toEqual([undefined]);
    expect(Object.hasOwn(document, "activeElement")).toBe(false);
  });

  it("keeps running when a form is sent without preventDefault", async () => {
    const code = `function App() { return <form onSubmit={(e) => e.target.dataset.safe && e.preventDefault()}><button>Send</button></form>; }`;
    const result = await runReact(code, [
      test(
        `render(<App />);
         await userEvent.click(screen.getByRole("button"));
         expect(logs.map((l) => l.text).join()).toContain("preventDefault");`,
      ),
      test(
        `render(<App />);
         screen.getByRole("button").form.dataset.safe = "yes";
         const before = logs.length;
         await userEvent.click(screen.getByRole("button"));
         expect(logs.length).toBe(before);`,
        "prevented",
      ),
    ]);
    expect(result.tests?.map((t) => t.message)).toEqual([undefined, undefined]);
  });

  it("passes on React's warnings", async () => {
    const code = `function App() { return <ul>{["a", "b"].map((x) => <li>{x}</li>)}</ul>; }`;
    const result = await runReact(code, [
      test(`render(<App />); expect(logs.some((l) => l.text.includes('unique "key" prop'))).toBe(true);`),
    ]);
    expect(result.tests?.[0].message).toBeUndefined();
  });

  it.each([
    ["a loop", `function App() { while (true) {} }`],
    ["a loop without a block", `let n = 0; function App() { for (;;) n++; }`],
    [
      "an effect that always sets state",
      `import { useEffect, useState } from "react";
      function App() { const [n, setN] = useState(0); useEffect(() => { setN(n + 1); }); return <p>{n}</p>; }`,
    ],
  ])(
    "stops %s",
    async (_name, code) => {
      const started = performance.now();
      const result = await runReact(code, [
        test(`render(<App />); expect(1).toBe(1);`),
        test(`render(<App />);`, "second"),
      ]);
      expect(result.tests?.map((t) => t.passed)).toEqual([false, false]);
      expect(result.tests?.[0].message).toMatch(/Stopped|Maximum update depth/);
      expect(performance.now() - started).toBeLessThan(6000);
    },
    10_000,
  );

  it("shows the component in the preview", async () => {
    const result = await runReact(COUNTER, [], "preview");
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(result.hasApp).toBe(true);
    expect(document.getElementById("root")?.textContent).toBe("Clicked 0");
  });
});

describe("transformModule", () => {
  it("replaces imports, removes exports and guards loops and functions", () => {
    const code = `import React, { useState as s } from "react";
import * as Dom from "react-dom";
export const a = () => { return 1; };
export default function B() { for (const x of []) x; }
export { a as c };`;
    const result = transformModule(code);
    expect(result).toContain('const React = __modules["react"].default ?? __modules["react"];');
    expect(result).toContain('const { useState: s } = __modules["react"];');
    expect(result).toContain('const Dom = __modules["react-dom"];');
    expect(result).toContain("const a = () => {__guard(); return 1; };");
    expect(result).toContain("function B() {__guard(); for (const x of []) {__guard();x;} }");
    expect(result).not.toMatch(/\b(import|export)\b/);
  });

  it("explains which packages are missing", () => {
    expect(() => transformModule('import _ from "lodash";')).toThrow('"lodash" is not available');
  });

  it("keeps nested loops without blocks valid", () => {
    const body = transformModule(
      "let n = 0; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) n++; result.push(n);",
    );
    const result: number[] = [];
    new Function("__guard", "result", body)(() => {}, result);
    expect(result).toEqual([9]);
  });
});
