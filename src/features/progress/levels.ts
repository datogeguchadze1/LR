export type XpSummary = { total: number; level: number; levelStart: number; nextLevelAt: number | null };

/** Progress within the current level, 0..1. At the top level the bar is full. */
export function levelProgress(summary: XpSummary): { earned: number; needed: number; ratio: number } {
  if (summary.nextLevelAt === null) return { earned: 0, needed: 0, ratio: 1 };
  const span = summary.nextLevelAt - summary.levelStart;
  const earned = summary.total - summary.levelStart;
  return {
    earned,
    needed: summary.nextLevelAt - summary.total,
    ratio: span > 0 ? Math.min(1, earned / span) : 1,
  };
}

/** Same rule as the database's xp_summary(): the highest threshold reached. */
export function levelFor(total: number, thresholds: number[]): XpSummary {
  let level = 1;
  thresholds.forEach((min, i) => {
    if (total >= min) level = i + 1;
  });
  return {
    total,
    level,
    levelStart: thresholds[level - 1] ?? 0,
    nextLevelAt: level < thresholds.length ? thresholds[level] : null,
  };
}
