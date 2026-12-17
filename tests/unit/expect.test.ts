import { describe, expect as vexpect, it } from "vitest";
import { createExpect } from "@/features/runner/expect";

const { expect, deepEqual, format } = createExpect();

describe("runner expect", () => {
  it("passes matching assertions", () => {
    expect(1 + 1).toBe(2);
    expect({ a: [1, { b: 2 }] }).toEqual({ a: [1, { b: 2 }] });
    expect(new Map([["a", 1]])).toEqual(new Map([["a", 1]]));
    expect("closure").toMatch(/clo/);
    expect([1, 2, 3]).toContain(2);
    expect(() => {
      throw new Error("boom");
    }).toThrow("boom");
    expect(0.1 + 0.2).toBeCloseTo(0.3);
    expect(5).not.toBe(6);
  });

  it("reports expected and actual on failure", () => {
    try {
      expect([1, 2]).toEqual([1, 3]);
      throw new Error("should have failed");
    } catch (error) {
      const e = error as { name: string; message: string; expected: string; actual: string };
      vexpect(e.name).toBe("AssertionError");
      vexpect(e.expected).toBe("[1,3]");
      vexpect(e.actual).toBe("[1,2]");
    }
  });

  it("distinguishes prototypes and handles cycles", () => {
    vexpect(deepEqual([], {})).toBe(false);
    const a: Record<string, unknown> = {};
    a.self = a;
    const b: Record<string, unknown> = {};
    b.self = b;
    vexpect(deepEqual(a, b)).toBe(true);
  });

  it("treats NaN as equal to NaN", () => {
    expect(NaN).toBe(NaN);
  });

  it("formats special values", () => {
    vexpect(format(undefined)).toBe("undefined");
    vexpect(format(() => 1)).toBe("[Function anonymous]");
    vexpect(format(10n)).toBe("10n");
  });

  it("fails toThrow when nothing is thrown", () => {
    vexpect(() => expect(() => 1).toThrow()).toThrow(/to throw/);
  });
});
