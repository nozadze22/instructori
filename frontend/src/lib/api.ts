import { humanizeApiError } from "@/lib/api-errors";

export const API_URL = "/api";

export function getApiUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const base = API_URL.endsWith("/") ? API_URL.slice(0, -1) : API_URL;
  return `${base}${normalizedPath}`;
}

export class SessionReplacedError extends Error {
  constructor() {
    super(
      "სესია შეწყვეტილია — სისტემაში სხვა მოწყობიდან შესვლა მოხდა.",
    );
    this.name = "SessionReplacedError";
  }
}

export class ApiRequestError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
  }
}

const SESSION_REPLACED_PATTERN = /logged in on another device/i;

const AUTH_SKIP_REFRESH = new Set([
  "/auth/login",
  "/auth/register",
  "/auth/register/student",
  "/auth/verify-email",
  "/auth/resend-verification",
  "/auth/forgot-password",
  "/auth/reset-password",
  "/auth/refresh",
  "/auth/logout",
  "/admin/login",
  "/admin/setup",
]);

let refreshInFlight: Promise<boolean> | null = null;

/** Fail fast when Fly/Vercel proxy or API is slow — avoids hung parallel queries. */
const API_REQUEST_TIMEOUT_MS = 12_000;

function withTimeoutSignal(init: RequestInit = {}): RequestInit {
  const timeoutSignal = AbortSignal.timeout(API_REQUEST_TIMEOUT_MS);
  const signal =
    init.signal != null
      ? AbortSignal.any([init.signal, timeoutSignal])
      : timeoutSignal;
  return { ...init, signal };
}

async function parseErrorMessage(response: Response): Promise<string> {
  const text = (await response.text()).trim();
  if (!text) {
    return `Request failed: ${response.status} ${response.statusText}`;
  }

  if (/^<!doctype html|^<html/i.test(text)) {
    if (
      /DNS_HOSTNAME_RESOLVED_PRIVATE|could not be found/i.test(text)
    ) {
      return "API proxy ვერ მიუკავშირდა backend-ს. Vercel-ზე დააყენე BACKEND_URL (HTTPS, მაგ. Fly.io API) და გადააგდე deploy.";
    }
    if (response.status === 404) {
      return "API მისამართი ვერ მოიძებნა. გაუშვი backend (pnpm dev, პორტი 4001) და გადატვირთე frontend.";
    }
    return "სერვისმა HTML უპასუხა JSON-ის ნაცვლად. შეამოწმე backend და /api proxy.";
  }

  try {
    const parsed = JSON.parse(text) as { message?: unknown; error?: unknown };
    if (typeof parsed.message === "string" && parsed.message) {
      return parsed.message;
    }
    if (Array.isArray(parsed.message) && parsed.message.length > 0) {
      return parsed.message.map(String).join(", ");
    }
    if (typeof parsed.error === "string" && parsed.error) {
      return parsed.error;
    }
  } catch {
    // Non-JSON error body: use raw text below.
  }

  return text;
}

function isSessionReplacedMessage(message: string): boolean {
  return SESSION_REPLACED_PATTERN.test(message);
}

function requestInit(init: RequestInit = {}): RequestInit {
  const { headers: initHeaders, ...rest } = init;
  return {
    ...rest,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(initHeaders ?? {}),
    },
  };
}

async function refreshSession(): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = fetch(
      getApiUrl("/auth/refresh"),
      withTimeoutSignal({
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
      }),
    )
      .then((response) => response.ok)
      .catch(() => false)
      .finally(() => {
        refreshInFlight = null;
      });
  }

  return refreshInFlight;
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  let response: Response;

  try {
    response = await fetch(getApiUrl(path), withTimeoutSignal(requestInit(init)));
  } catch (error) {
    throw new Error(humanizeApiError(error));
  }

  if (response.status === 401 && !AUTH_SKIP_REFRESH.has(path)) {
    const unauthorizedMessage = await parseErrorMessage(response.clone());

    if (isSessionReplacedMessage(unauthorizedMessage)) {
      throw new SessionReplacedError();
    }

    const refreshed = await refreshSession();
    if (refreshed) {
      try {
        const retried = await fetch(
          getApiUrl(path),
          withTimeoutSignal(requestInit(init)),
        );
        return readResponse<T>(retried);
      } catch (error) {
        throw new Error(humanizeApiError(error));
      }
    }

    throw new Error(humanizeApiError(unauthorizedMessage || "Unauthorized"));
  }

  return readResponse<T>(response);
}

async function readResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const message = await parseErrorMessage(response);
    if (response.status === 401 && isSessionReplacedMessage(message)) {
      throw new SessionReplacedError();
    }
    throw new ApiRequestError(humanizeApiError(message), response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
