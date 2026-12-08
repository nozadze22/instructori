import { ApiRequestError, SessionReplacedError } from "@/lib/api";

/** True when the user should be sent to login (no usable session). */
export function isAuthSessionLost(
  me: unknown,
  isLoading: boolean,
  isError: boolean,
  error: unknown,
): boolean {
  if (isLoading) return false;
  if (!me) return true;
  if (!isError) return false;
  if (error instanceof SessionReplacedError) return true;
  if (error instanceof ApiRequestError) {
    return error.status === 401 || error.status === 403;
  }
  return false;
}

/** Use cached `me` for route guards only after a successful fetch (avoids redirect loops on 502). */
export function canTrustMeForRouteGuards(
  me: unknown,
  isLoading: boolean,
  isFetching: boolean,
  isError: boolean,
): boolean {
  return Boolean(me) && !isLoading && !isFetching && !isError;
}