import { ApiRequestError } from "@/lib/api";

/** Avoid hammering a sick API — do not retry 5xx or obvious outages. */
export function shouldRetryQuery(
  failureCount: number,
  error: unknown,
): boolean {
  if (failureCount >= 1) return false;
  if (error instanceof ApiRequestError) {
    if (error.status >= 500) return false;
    if (error.status === 429) return false;
  }
  if (error instanceof Error && /timeout|abort|network/i.test(error.message)) {
    return false;
  }
  return true;
}