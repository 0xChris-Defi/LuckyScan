/**
 * Utility functions for formatting numbers and currency values
 */

/**
 * Format market cap to human-readable format (K/M/B)
 * 
 * Examples:
 * - 65000 → "65K"
 * - 323000 → "323K"
 * - 3500000 → "3.5M"
 * - 500000000 → "500M"
 * - 1200000000 → "1.2B"
 * 
 * @param value Market cap value
 * @param decimals Number of decimal places (default: 1)
 * @returns Formatted string
 */
export function formatMarketCap(value: number, decimals: number = 1): string {
  if (value === 0) return '0';
  if (isNaN(value) || !isFinite(value)) return 'N/A';

  const absValue = Math.abs(value);
  const sign = value < 0 ? '-' : '';

  if (absValue >= 1_000_000_000) {
    // Billions (B)
    const formatted = (absValue / 1_000_000_000).toFixed(decimals);
    return `${sign}${removeTrailingZeros(formatted)}B`;
  } else if (absValue >= 1_000_000) {
    // Millions (M)
    const formatted = (absValue / 1_000_000).toFixed(decimals);
    return `${sign}${removeTrailingZeros(formatted)}M`;
  } else if (absValue >= 1_000) {
    // Thousands (K)
    const formatted = (absValue / 1_000).toFixed(decimals);
    return `${sign}${removeTrailingZeros(formatted)}K`;
  } else {
    // Less than 1000
    return `${sign}${absValue.toFixed(0)}`;
  }
}

/**
 * Remove trailing zeros from decimal string
 * 
 * Examples:
 * - "3.50" → "3.5"
 * - "1.00" → "1"
 * - "2.10" → "2.1"
 * 
 * @param value Decimal string
 * @returns String without trailing zeros
 */
function removeTrailingZeros(value: string): string {
  return value.replace(/\.?0+$/, '');
}

/**
 * Format number with thousands separator
 * 
 * Examples:
 * - 1234 → "1,234"
 * - 1234567 → "1,234,567"
 * 
 * @param value Number value
 * @returns Formatted string with commas
 */
export function formatNumberWithCommas(value: number): string {
  if (isNaN(value) || !isFinite(value)) return 'N/A';
  return value.toLocaleString('en-US');
}

/**
 * Format holder count (round to integer and add commas)
 * 
 * Examples:
 * - 1234.56 → "1,235"
 * - 5741787 → "5,741,787"
 * 
 * @param value Holder count value
 * @returns Formatted string
 */
export function formatHolderCount(value: number): string {
  if (isNaN(value) || !isFinite(value)) return 'N/A';
  const rounded = Math.round(value);
  return formatNumberWithCommas(rounded);
}
