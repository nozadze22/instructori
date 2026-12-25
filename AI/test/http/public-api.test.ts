import { describe, expect, it } from "vitest";
import { handleCorsPreflight, withCors } from "../../src/http/cors.js";
import { sanitizeLogFields } from "../../src/observability/logger.js";
import type { WorkerEnv } from "../../src/env.js";

const env = {
  CORS_ALLOWED_ORIGINS: "http://localhost:3001",
  ENVIRONMENT: "development",
} as WorkerEnv;

describe("public API CORS", () => {
  it("answers OPTIONS for allowed origin", () => {
    const request = new Request("http://localhost/api/v1/health", {
      method: "OPTIONS",
      headers: { origin: "http://localhost:3001" },
    });
    const response = handleCorsPreflight(request, env);
    expect(response?.status).toBe(204);
    expect(response?.headers.get("Access-Control-Allow-Origin")).toBe(
      "http://localhost:3001",
    );
  });

  it("merges cors on JSON responses", () => {
    const request = new Request("http://localhost/api/v1/health", {
      headers: { origin: "http://localhost:3001" },
    });
    const base = Response.json({ ok: true });
    const merged = withCors(request, env, base);
    expect(merged.headers.get("Access-Control-Allow-Origin")).toBe(
      "http://localhost:3001",
    );
  });
});

describe("logger sanitization", () => {
  it("redacts token-like fields", () => {
    expect(sanitizeLogFields({ access_token: "abc", userId: "u1" })).toEqual({
      access_token: "[redacted]",
      userId: "u1",
    });
  });
});