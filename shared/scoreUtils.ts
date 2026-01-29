/**
 * Shared utility for converting numeric scores to Chinese fortune levels.
 * This function was previously duplicated across 8 different files.
 */

export type ScoreLevel = "大吉" | "吉" | "中平" | "凶" | "大凶";

/**
 * Converts a numeric score (0-100) to a Chinese fortune level.
 * @param score - The numeric score (0-100)
 * @returns The corresponding Chinese fortune level
 */
export function getScoreLevel(score: number): ScoreLevel {
  if (score >= 80) return "大吉";
  if (score >= 60) return "吉";
  if (score >= 40) return "中平";
  if (score >= 20) return "凶";
  return "大凶";
}
