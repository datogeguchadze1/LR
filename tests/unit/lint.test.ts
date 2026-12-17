import { describe, expect, it } from "vitest";
import { formatCode, languageForPath } from "@/features/editor/format";
import { lint } from "@/features/editor/lint";

describe("browser ESLint", () => {
  it("reports undefined variables and const reassignment", () => {
    const messages = lint("const a = 1;\na = 2;\nconsole.log(b);", "browser");
    expect(messages.map((m) => m.ruleId)).toEqual(expect.arrayContaining(["no-const-assign", "no-undef"]));
  });

  it("knows browser globals in browser mode and Node globals in node mode", () => {
    expect(lint("document.title = 'x';", "browser").filter((m) => m.ruleId === "no-undef")).toEqual([]);
    expect(lint("document.title = 'x';", "node").some((m) => m.ruleId === "no-undef")).toBe(true);
    expect(lint("process.exit(0);", "node", "script").filter((m) => m.ruleId === "no-undef")).toEqual([]);
  });

  it("warns about var", () => {
    expect(lint("var x = 1;\nconsole.log(x);", "browser")[0]).toMatchObject({
      ruleId: "no-var",
      severity: 1,
    });
  });
});

describe("Prettier", () => {
  it("formats JavaScript", async () => {
    expect(await formatCode("const  x={a:1,b:[1,2]}", "javascript")).toBe("const x = { a: 1, b: [1, 2] };\n");
  });

  it("maps file extensions to languages", () => {
    expect(languageForPath("src/app.mjs")).toBe("javascript");
    expect(languageForPath("styles/site.css")).toBe("css");
    expect(languageForPath("README")).toBe("plaintext");
  });
});
