import { getApiUrl, ApiRequestError, SessionReplacedError } from "@/lib/api";
import { humanizeApiError } from "@/lib/api-errors";

async function refreshSession(): Promise<boolean> {
  const response = await fetch(getApiUrl("/auth/refresh"), {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
  });
  return response.ok;
}

export const THEORY_API_URL = "/api/theory";

export function getTheoryApiUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const base = THEORY_API_URL.endsWith("/")
    ? THEORY_API_URL.slice(0, -1)
    : THEORY_API_URL;
  return `${base}${normalizedPath}`;
}

async function readResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const text = (await response.text()).trim();
    let message = text || `Request failed: ${response.status}`;
    try {
      const parsed = JSON.parse(text) as { message?: unknown };
      if (typeof parsed.message === "string" && parsed.message) {
        message = parsed.message;
      }
    } catch {
      /* use raw text */
    }
    throw new ApiRequestError(humanizeApiError(message), response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

/** Theory microservice — same auth cookies as main API. */
export async function theoryApiRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const isPublicRoute =
    path.startsWith("/public/") || path.startsWith("public/");
  try {
    const response = await fetch(getTheoryApiUrl(path), {
      ...init,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(init.headers ?? {}),
      },
      signal: AbortSignal.timeout(12_000),
    });

    if (response.status === 401 && !isPublicRoute) {
      const refreshed = await refreshSession();
      if (!refreshed) {
        throw new ApiRequestError("Unauthorized", 401);
      }
      const retried = await fetch(getTheoryApiUrl(path), {
        ...init,
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          ...(init.headers ?? {}),
        },
        signal: AbortSignal.timeout(12_000),
      });
      return readResponse<T>(retried);
    }

    return readResponse<T>(response);
  } catch (error) {
    if (error instanceof SessionReplacedError || error instanceof ApiRequestError) {
      throw error;
    }
    throw new Error(humanizeApiError(error));
  }
}