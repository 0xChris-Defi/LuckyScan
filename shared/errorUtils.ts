/**
 * Utility functions for safe error handling with proper TypeScript types.
 */

/**
 * Extracts an error message from an unknown error value.
 * @param error - The error value (could be Error, string, or anything)
 * @returns A string error message
 */
export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === "string") {
    return error;
  }
  return "An unknown error occurred";
}

/**
 * Checks if an error has a specific code property (useful for database errors).
 * @param error - The error value
 * @param code - The error code to check for
 * @returns True if the error has the specified code
 */
export function isErrorWithCode(error: unknown, code: string): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code: unknown }).code === code
  );
}
