import { ApiRequestError, getApiUrl, SessionReplacedError } from "@/lib/api";
import { humanizeApiError } from "@/lib/api-errors";

const AI_API_BASE = "/api/ai";

async function refreshSession(): Promise<boolean> {
  const response = await fetch(getApiUrl("/auth/refresh"), {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
  });
  return response.ok;
}

export function getAiAdminApiUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${AI_API_BASE}${normalizedPath}`;
}

async function readResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const text = (await response.text()).trim();
    let message = text || `Request failed: ${response.status}`;
    try {
      const parsed = JSON.parse(text) as {
        message?: unknown;
        error?: { message?: string };
      };
      if (typeof parsed.message === "string" && parsed.message) {
        message = parsed.message;
      } else if (parsed.error?.message) {
        message = parsed.error.message;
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

export async function aiAdminApiRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const url = getAiAdminApiUrl(path);
  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }

  try {
    let response = await fetch(url, {
      ...init,
      credentials: "include",
      headers,
      signal: init.signal ?? AbortSignal.timeout(120_000),
    });

    if (response.status === 401) {
      const refreshed = await refreshSession();
      if (!refreshed) {
        throw new ApiRequestError("Unauthorized", 401);
      }
      response = await fetch(url, {
        ...init,
        credentials: "include",
        headers,
        signal: init.signal ?? AbortSignal.timeout(120_000),
      });
    }

    return readResponse<T>(response);
  } catch (error) {
    if (error instanceof SessionReplacedError || error instanceof ApiRequestError) {
      throw error;
    }
    throw new Error(humanizeApiError(error));
  }
}