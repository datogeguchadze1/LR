import { describe, expect, it } from "vitest";
import { parseInline } from "@/features/content/inline";

describe("parseInline", () => {
  it("parses code, strong, emphasis and links", () => {
    expect(parseInline("Use `let` **not** *var*, see [MDN](https://developer.mozilla.org).")).toEqual([
      { kind: "text", value: "Use " },
      { kind: "code", value: "let" },
      { kind: "text", value: " " },
      { kind: "strong", children: [{ kind: "text", value: "not" }] },
      { kind: "text", value: " " },
      { kind: "em", children: [{ kind: "text", value: "var" }] },
      { kind: "text", value: ", see " },
      { kind: "link", href: "https://developer.mozilla.org", children: [{ kind: "text", value: "MDN" }] },
      { kind: "text", value: "." },
    ]);
  });

  it("does not interpret markup inside code", () => {
    expect(parseInline("`a * b * c`")).toEqual([{ kind: "code", value: "a * b * c" }]);
  });

  it("rejects unsafe link targets", () => {
    const nodes = parseInline("[x](javascript:alert(1)) [y](//evil.com) [z](http://plain.com)");
    expect(nodes.every((n) => n.kind === "text")).toBe(true);
  });

  it("allows relative and anchor links", () => {
    expect(parseInline("[a](/learn/x)")[0]).toMatchObject({ kind: "link", href: "/learn/x" });
    expect(parseInline("[b](#scope)")[0]).toMatchObject({ kind: "link", href: "#scope" });
  });

  it("keeps a lone asterisk as text, as in multiplication", () => {
    expect(parseInline("2 * 3 = 6")).toEqual([{ kind: "text", value: "2 * 3 = 6" }]);
  });

  it("supports escapes", () => {
    expect(parseInline("\\*not em\\*")).toEqual([{ kind: "text", value: "*not em*" }]);
  });
});
