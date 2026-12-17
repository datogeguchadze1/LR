import { describe, expect, it } from "vitest";
import { sortingSteps } from "@/features/content/visualizations/sorting";

describe("sorting visualization steps", () => {
  it.each(["bubble", "selection", "insertion"] as const)(
    "%s ends sorted with every position final",
    (algorithm) => {
      const steps = sortingSteps(algorithm, [5, 2, 8, 1, 9, 3]);
      const last = steps[steps.length - 1].state;
      expect(last.values).toEqual([1, 2, 3, 5, 8, 9]);
      expect([...last.sorted].sort()).toEqual([0, 1, 2, 3, 4, 5]);
      expect(last.comparisons).toBeGreaterThan(0);
    },
  );

  it("bubble sort stops early on sorted input", () => {
    const last = sortingSteps("bubble", [1, 2, 3, 4]).at(-1)!.state;
    expect(last.comparisons).toBe(3);
    expect(last.writes).toBe(0);
  });
});
