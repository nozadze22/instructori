import { GatewayError } from "../errors/gateway-errors.js";
import type { GatewayConfig } from "../config.js";

export type ApiClientOptions = {
  config: GatewayConfig;
  /** End-user JWT access token — forwarded as Bearer; never log or return to the model. */
  accessToken?: string;
  fetchImpl?: typeof fetch;
};

export type ApiRequestOptions = {
  method: "GET" | "POST" | "PATCH" | "DELETE";
  path: string;
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
  /** Default true for GET */
  retrySafe?: boolean;
};

/** Workers `fetch` throws Illegal invocation if called as a method (`this.fetchImpl(...)`). */
function bindFetch(fetchImpl?: typeof fetch): typeof fetch {
  if (fetchImpl) {
    return fetchImpl;
  }
  return ((input, init) => fetch(input, init)) as typeof fetch;
}

export class InstructoriApiClient {
  private readonly fetchImpl: typeof fetch;

  constructor(private readonly options: ApiClientOptions) {
    this.fetchImpl = bindFetch(options.fetchImpl);
  }

  async requestJson<T>(req: ApiRequestOptions): Promise<T> {
    const url = this.buildUrl(req.path, req.query);
    const retrySafe = req.retrySafe ?? req.method === "GET";
    const attempts = retrySafe ? this.options.config.maxRetries + 1 : 1;

    let lastError: unknown;
    for (let attempt = 0; attempt < attempts; attempt++) {
      try {
        return await this.executeOnce<T>(url, req);
      } catch (err) {
        lastError = err;
        if (
          !(err instanceof GatewayError) ||
          !err.retryable ||
          attempt >= attempts - 1
        ) {
          throw err;
        }
        await sleep(150 * 2 ** attempt);
      }
    }
    throw lastError;
  }

  private async executeOnce<T>(url: string, req: ApiRequestOptions): Promise<T> {
    const headers = new Headers({ Accept: "application/json" });
    if (req.body !== undefined) {
      headers.set("Content-Type", "application/json");
    }
    if (this.options.accessToken) {
      headers.set("Authorization", `Bearer ${this.options.accessToken}`);
    }

    const init: RequestInit = {
      method: req.method,
      headers,
      signal: AbortSignal.timeout(this.options.config.requestTimeoutMs),
    };
    if (req.body !== undefined) {
      init.body = JSON.stringify(req.body);
    }

    let response: Response;
    try {
      response = await this.fetchImpl(url, init);
    } catch (err) {
      if (err instanceof DOMException && err.name === "TimeoutError") {
        throw new GatewayError("TIMEOUT", "Instructori API request timed out", {
          retryable: true,
        });
      }
      const cause =
        err instanceof Error ? err.message : "network error";
      throw new GatewayError(
        "NETWORK",
        `Could not reach Instructori API (${cause})`,
        {
          retryable: true,
          cause: err,
        },
      );
    }

    if (response.status === 401) {
      throw new GatewayError("UNAUTHORIZED", "Authentication required", {
        status: 401,
      });
    }
    if (response.status === 403) {
      throw new GatewayError("FORBIDDEN", "Operation not permitted", {
        status: 403,
      });
    }
    if (response.status === 404) {
      throw new GatewayError("NOT_FOUND", "Resource not found", {
        status: 404,
      });
    }
    if (response.status === 429) {
      throw new GatewayError("RATE_LIMITED", "Rate limit exceeded", {
        status: 429,
        retryable: true,
      });
    }
    if (response.status >= 500) {
      throw new GatewayError(
        "BACKEND_UNAVAILABLE",
        "Instructori API is temporarily unavailable",
        { status: response.status, retryable: true },
      );
    }
    if (!response.ok) {
      throw new GatewayError(
        "VALIDATION",
        `Instructori API returned status ${response.status}`,
        { status: response.status },
      );
    }

    const text = await response.text();
    if (!text) {
      return undefined as T;
    }
    try {
      return JSON.parse(text) as T;
    } catch {
      throw new GatewayError("BACKEND_UNAVAILABLE", "Invalid JSON from API", {
        status: response.status,
      });
    }
  }

  private buildUrl(
    path: string,
    query?: Record<string, string | number | boolean | undefined>,
  ): string {
    const base = this.options.config.instructoriApiBaseUrl.replace(/\/$/, "");
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    const url = new URL(`${base}${normalizedPath}`);
    if (query) {
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined) {
          url.searchParams.set(key, String(value));
        }
      }
    }
    return url.toString();
  }
}

export class TheoryApiClient {
  constructor(
    private readonly config: GatewayConfig,
    fetchImpl?: typeof fetch,
  ) {
    this.fetchImpl = bindFetch(fetchImpl);
  }

  private readonly fetchImpl: typeof fetch;

  async postJson<T>(path: string, body: unknown): Promise<T> {
    const secret = this.config.theoryAssistantSecret?.trim();
    if (!secret) {
      throw new GatewayError(
        "API_NOT_AVAILABLE",
        "Theory assistant lookup is not configured",
      );
    }

    const base = this.config.theoryApiBaseUrl.replace(/\/$/, "");
    const url = `${base}${path.startsWith("/") ? path : `/${path}`}`;

    let response: Response;
    try {
      response = await this.fetchImpl(url, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          "x-theory-assistant-secret": secret,
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(this.config.requestTimeoutMs),
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "TimeoutError") {
        throw new GatewayError("TIMEOUT", "Theory service request timed out", {
          retryable: true,
        });
      }
      throw new GatewayError("NETWORK", "Could not reach theory service", {
        retryable: true,
        cause: err,
      });
    }

    if (response.status === 401 || response.status === 403) {
      throw new GatewayError("FORBIDDEN", "Theory lookup is not permitted", {
        status: response.status,
      });
    }
    if (response.status === 404) {
      throw new GatewayError("NOT_FOUND", "Theory question not found", {
        status: 404,
      });
    }
    if (response.status === 400) {
      throw new GatewayError("VALIDATION", "Theory lookup request was invalid", {
        status: 400,
      });
    }
    if (!response.ok) {
      throw new GatewayError(
        "BACKEND_UNAVAILABLE",
        `Theory service returned ${response.status}`,
        { status: response.status, retryable: response.status >= 500 },
      );
    }
    return (await response.json()) as T;
  }
}

export class LicenseApiClient {
  constructor(
    private readonly config: GatewayConfig,
    fetchImpl?: typeof fetch,
  ) {
    this.fetchImpl = bindFetch(fetchImpl);
  }

  private readonly fetchImpl: typeof fetch;

  async getJson<T>(
    path: string,
    query?: Record<string, string | number | boolean | undefined>,
  ): Promise<T> {
    const base = this.config.licenseApiBaseUrl.replace(/\/$/, "");
    const url = new URL(`${base}${path.startsWith("/") ? path : `/${path}`}`);
    if (query) {
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined) {
          url.searchParams.set(key, String(value));
        }
      }
    }

    let response: Response;
    try {
      response = await this.fetchImpl(url.toString(), {
        method: "GET",
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(this.config.requestTimeoutMs),
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "TimeoutError") {
        throw new GatewayError("TIMEOUT", "License service request timed out", {
          retryable: true,
        });
      }
      throw new GatewayError("NETWORK", "Could not reach license service", {
        retryable: true,
        cause: err,
      });
    }

    if (!response.ok) {
      throw new GatewayError(
        "BACKEND_UNAVAILABLE",
        `License service returned ${response.status}`,
        { status: response.status, retryable: response.status >= 500 },
      );
    }
    return (await response.json()) as T;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}