import { describe, expect, it } from "vitest";
import { levelFor, levelProgress } from "@/features/progress/levels";

const thresholds = [0, 100, 250, 500];

describe("levelFor", () => {
  it("starts at level 1", () => {
    expect(levelFor(0, thresholds)).toEqual({ total: 0, level: 1, levelStart: 0, nextLevelAt: 100 });
  });
  it("reaches a level exactly at its threshold", () => {
    expect(levelFor(100, thresholds).level).toBe(2);
    expect(levelFor(99, thresholds).level).toBe(1);
  });
  it("has no next level at the top", () => {
    expect(levelFor(9999, thresholds)).toMatchObject({ level: 4, nextLevelAt: null });
  });
});

describe("levelProgress", () => {
  it("measures progress inside the current level", () => {
    expect(levelProgress(levelFor(175, thresholds))).toEqual({ earned: 75, needed: 75, ratio: 0.5 });
  });
  it("is full at the top level", () => {
    expect(levelProgress(levelFor(600, thresholds)).ratio).toBe(1);
  });
});
