/**
 * Safe JSON parsing utilities to prevent server crashes from malformed JSON.
 */

/**
 * Safely parses a JSON string, returning a fallback value if parsing fails.
 * @param json - The JSON string to parse
 * @param fallback - The value to return if parsing fails
 * @returns The parsed object or the fallback value
 */
export function safeJsonParse<T>(json: string | null | undefined, fallback: T): T {
  if (json === null || json === undefined) {
    return fallback;
  }
  try {
    return JSON.parse(json) as T;
  } catch {
    console.warn("[safeJsonParse] Failed to parse JSON, using fallback:", { json: json.substring(0, 100) });
    return fallback;
  }
}

/**
 * Safely parses a JSON string, returning null if parsing fails.
 * @param json - The JSON string to parse
 * @returns The parsed object or null
 */
export function safeJsonParseOrNull<T>(json: string | null | undefined): T | null {
  if (json === null || json === undefined) {
    return null;
  }
  try {
    return JSON.parse(json) as T;
  } catch {
    console.warn("[safeJsonParseOrNull] Failed to parse JSON:", { json: json.substring(0, 100) });
    return null;
  }
}
