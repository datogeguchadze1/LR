import { describe, expect, it } from "vitest";
import { reachedStep, stepPassed, toResults, type StepTest } from "@/features/guided/steps";

const test = (id: string, mandatory = true): StepTest => ({
  id,
  name: id,
  kind: "unit",
  code: "",
  mandatory,
});
const steps = [{ tests: [test("a"), test("a2", false)] }, { tests: [test("b")] }, { tests: [test("c")] }];

describe("steps of a guided project", () => {
  it("starts with the first step", () => {
    expect(reachedStep(steps, {})).toBe(0);
    expect(reachedStep(steps, { a: false, a2: true })).toBe(0);
  });

  it("opens the next step when the mandatory tests pass", () => {
    expect(reachedStep(steps, { a: true, a2: false })).toBe(1);
    expect(reachedStep(steps, { a: true, b: true })).toBe(2);
  });

  it("stays at the last step", () => {
    expect(reachedStep(steps, { a: true, b: true, c: true })).toBe(2);
  });

  it("keeps a step open when an earlier one breaks", () => {
    expect(reachedStep(steps, { a: false, b: true })).toBe(1);
  });

  it("does not count tests that have not run", () => {
    expect(stepPassed(steps[1].tests, { a: true })).toBe(false);
    expect(stepPassed(steps[0].tests, { a: true })).toBe(true);
  });

  it("reads saved results and ignores anything else", () => {
    expect(toResults({ tests: [{ id: "a", passed: true }, { id: "b", passed: false }, { id: 3 }] })).toEqual({
      a: true,
      b: false,
    });
    expect(toResults(null)).toEqual({});
    expect(toResults({ tests: "no" })).toEqual({});
  });
});
