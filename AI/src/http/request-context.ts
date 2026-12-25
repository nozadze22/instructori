import type { AuthUserDto } from "../gateway/contracts/auth.js";
import { TRUSTED_CONTEXT_HEADERS } from "../core/context/resolve-trusted-context.js";
import type { WorkerEnv } from "../env.js";

const DEV_AGENT_ROLES = new Set<AuthUserDto["role"]>([
  "ADMIN",
  "INSTRUCTOR",
  "USER",
]);

const MAX_BODY_BYTES = 256 * 1024;

export function getRequestId(request: Request): string {
  return (
    request.headers.get("x-instructori-request-id")?.trim() ||
    crypto.randomUUID()
  );
}

export function attachAuthFromRequest(request: Request): Request {
  const url = new URL(request.url);
  const tokenFromQuery = url.searchParams.get("access_token")?.trim();
  if (!tokenFromQuery) {
    return request;
  }
  const headers = new Headers(request.headers);
  if (!headers.get("x-instructori-access-token") && !headers.get("authorization")) {
    headers.set("x-instructori-access-token", tokenFromQuery);
  }
  return new Request(request, { headers });
}

/**
 * Browser WebSocket cannot send `x-instructori-*` headers. In local dev, the
 * client passes trusted identity via query (see frontend `useAgent` `query`).
 */
export function attachDevAgentAuthFromQuery(
  request: Request,
  env: WorkerEnv,
): Request {
  if (env.AI_GATEWAY_DEV_HEADER_AUTH !== "true") {
    return request;
  }
  const envName = env.ENVIRONMENT?.trim().toLowerCase();
  if (envName !== "development" && envName !== "local" && envName !== "test") {
    return request;
  }

  const url = new URL(request.url);
  if (!url.pathname.includes("/agents/")) {
    return request;
  }

  const userId =
    url.searchParams.get("instructori_user_id")?.trim() ||
    url.searchParams.get("user_id")?.trim();
  const roleRaw =
    url.searchParams.get("instructori_role")?.trim() ||
    url.searchParams.get("role")?.trim();
  if (!userId || !roleRaw || !DEV_AGENT_ROLES.has(roleRaw as AuthUserDto["role"])) {
    return request;
  }

  const headers = new Headers(request.headers);
  if (!headers.get(TRUSTED_CONTEXT_HEADERS.userId)) {
    headers.set(TRUSTED_CONTEXT_HEADERS.userId, userId);
  }
  if (!headers.get(TRUSTED_CONTEXT_HEADERS.role)) {
    headers.set(TRUSTED_CONTEXT_HEADERS.role, roleRaw);
  }
  return new Request(request, { headers });
}

export async function enforceBodySizeLimit(
  request: Request,
): Promise<Response | null> {
  if (request.method === "GET" || request.method === "HEAD") {
    return null;
  }
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_BODY_BYTES) {
    return Response.json({ error: "Payload too large" }, { status: 413 });
  }
  return null;
}

export function isInternalOnlyPath(pathname: string): boolean {
  return (
    pathname === "/api/knowledge/ingest" ||
    pathname.startsWith("/api/knowledge/ingest/") ||
    pathname === "/api/ai/test" ||
    pathname.startsWith("/api/ai/test/")
  );
}

export function isPublicApiPath(pathname: string): boolean {
  return pathname.startsWith("/api/v1/");
}

export function requireInternalAccess(
  request: Request,
  env: WorkerEnv,
): boolean {
  if (env.ENVIRONMENT === "development") {
    return true;
  }
  const secret = env.AI_INTERNAL_API_SECRET?.trim();
  if (!secret) {
    return false;
  }
  return request.headers.get("x-ai-internal-secret") === secret;
}