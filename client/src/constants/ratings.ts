/**
 * Rating level constants for divination scores
 * Centralized configuration to ensure consistency across the app.
 */

export type RatingLevel = "大吉" | "吉" | "中平" | "凶" | "大凶";

export const RATING_LEVELS: readonly RatingLevel[] = ["大吉", "吉", "中平", "凶", "大凶"] as const;

/**
 * Score ranges for each rating level
 */
export const RATING_SCORE_RANGES: Record<RatingLevel, { min: number; max: number; label: string }> = {
  "大吉": { min: 80, max: 100, label: "80-100" },
  "吉": { min: 60, max: 80, label: "60-80" },
  "中平": { min: 40, max: 60, label: "40-60" },
  "凶": { min: 20, max: 40, label: "20-40" },
  "大凶": { min: 0, max: 20, label: "0-20" },
} as const;

/**
 * Tailwind CSS text color classes for each rating level
 */
export const RATING_TEXT_COLORS: Record<RatingLevel, string> = {
  "大吉": "text-green-400",
  "吉": "text-green-400",
  "中平": "text-yellow-400",
  "凶": "text-orange-400",
  "大凶": "text-red-400",
} as const;

/**
 * Hex color values for charts and canvas rendering
 */
export const RATING_HEX_COLORS: Record<RatingLevel, string> = {
  "大吉": "#4ade80", // green-400
  "吉": "#22d3ee",   // cyan-400
  "中平": "#facc15", // yellow-400
  "凶": "#fb923c",   // orange-400
  "大凶": "#f87171", // red-400
} as const;

/**
 * Background color classes for badges/cards
 */
export const RATING_BG_COLORS: Record<RatingLevel, string> = {
  "大吉": "bg-green-500/20 border-green-500/30",
  "吉": "bg-green-500/20 border-green-500/30",
  "中平": "bg-yellow-500/20 border-yellow-500/30",
  "凶": "bg-orange-500/20 border-orange-500/30",
  "大凶": "bg-red-500/20 border-red-500/30",
} as const;

/**
 * Descriptions for each rating level
 */
export const RATING_DESCRIPTIONS: Record<RatingLevel, string> = {
  "大吉": "极其看好，强烈建议",
  "吉": "看好，可以考虑",
  "中平": "持平，需要谨慎",
  "凶": "看衰，建议回避",
  "大凶": "极其看衰，强烈回避",
} as const;

/**
 * Helper function to get text color for a rating level
 */
export function getRatingTextColor(level: string): string {
  return RATING_TEXT_COLORS[level as RatingLevel] ?? "text-gray-400";
}

/**
 * Helper function to get hex color for a rating level
 */
export function getRatingHexColor(level: string): string {
  return RATING_HEX_COLORS[level as RatingLevel] ?? "#9ca3af";
}

/**
 * Helper function to get background color for a rating level
 */
export function getRatingBgColor(level: string): string {
  return RATING_BG_COLORS[level as RatingLevel] ?? "bg-gray-500/20 border-gray-500/30";
}
