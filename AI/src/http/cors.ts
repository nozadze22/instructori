import type { WorkerEnv } from "../env.js";

export function parseAllowedOrigins(env: WorkerEnv): string[] {
  const raw =
    env.CORS_ALLOWED_ORIGINS?.trim() ||
    "http://localhost:3001,https://www.instructorebi.com,https://instructorebi.com";
  return raw
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
}

function isLocalDevOrigin(origin: string, env: WorkerEnv): boolean {
  const envName = env.ENVIRONMENT?.trim().toLowerCase();
  if (envName !== "development" && envName !== "local" && envName !== "test") {
    return false;
  }
  try {
    const url = new URL(origin);
    return url.hostname === "localhost" || url.hostname === "127.0.0.1";
  } catch {
    return false;
  }
}

export function corsHeaders(
  request: Request,
  env: WorkerEnv,
): Headers | null {
  const origin = request.headers.get("origin");
  if (!origin) {
    return null;
  }
  const allowed = parseAllowedOrigins(env);
  if (!allowed.includes(origin) && !isLocalDevOrigin(origin, env)) {
    return null;
  }
  return new Headers({
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers":
      "Content-Type, Authorization, x-instructori-access-token, x-instructori-request-id, x-instructori-session-id, x-instructori-locale, x-instructori-user-id, x-instructori-role",
    Vary: "Origin",
  });
}

export function handleCorsPreflight(
  request: Request,
  env: WorkerEnv,
): Response | null {
  if (request.method !== "OPTIONS") {
    return null;
  }
  const headers = corsHeaders(request, env);
  if (!headers) {
    return new Response(null, { status: 403 });
  }
  return new Response(null, { status: 204, headers });
}

export function withCors(
  request: Request,
  env: WorkerEnv,
  response: Response,
): Response {
  if (response.status === 101 || response.webSocket) {
    return response;
  }
  const cors = corsHeaders(request, env);
  if (!cors) {
    return response;
  }
  const merged = new Headers(response.headers);
  cors.forEach((value, key) => merged.set(key, value));
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: merged,
  });
}
