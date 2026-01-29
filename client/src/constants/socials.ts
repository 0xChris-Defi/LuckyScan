/**
 * Social media links for LuckyScan
 * Centralized configuration to ensure consistency across the app.
 */

export const SOCIAL_LINKS = {
  twitter: "https://x.com/luckyscan_ai",
  telegram: "https://t.me/LuckyScan_TG_bot",
  github: "https://github.com/0xChris-Defi/LuckyScan",
} as const;

export type SocialPlatform = keyof typeof SOCIAL_LINKS;
