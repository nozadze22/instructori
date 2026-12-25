import type { NextRequest } from "next/server";

const ACCESS_TOKEN_COOKIE = "access_token";

const TRUSTED_USER_ID = "x-instructori-user-id";
const TRUSTED_ROLE = "x-instructori-role";
const TRUSTED_LOCALE = "x-instructori-locale";
const ACCESS_HEADER = "x-instructori-access-token";

type MeShape = {
  userId?: string;
  role?: string;
};

function resolveBackendUrl(): string {
  const candidates = [
    process.env.BACKEND_URL,
    process.env.NEXT_PUBLIC_BACKEND_URL,
    "http://127.0.0.1:4001",
  ];
  for (const raw of candidates) {
    const value = raw?.trim().replace(/\/$/, "") ?? "";
    if (/^https?:\/\//i.test(value)) {
      return value;
    }
  }
  return "http://127.0.0.1:4001";
}

function readAccessToken(request: NextRequest): string | undefined {
  const fromCookie = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value?.trim();
  if (fromCookie) return fromCookie;
  const cookieHeader = request.headers.get("cookie");
  if (!cookieHeader) return undefined;
  for (const segment of cookieHeader.split(";")) {
    const trimmed = segment.trim();
    if (!trimmed.startsWith(`${ACCESS_TOKEN_COOKIE}=`)) continue;
    const raw = trimmed.slice(ACCESS_TOKEN_COOKIE.length + 1);
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  }
  return undefined;
}

/** Node-side auth/me — wrangler often cannot reach :4001 directly on Windows. */
export async function attachAiProxyTrustedHeaders(
  headers: Headers,
  request: NextRequest,
): Promise<void> {
  const token = readAccessToken(request);
  if (token && !headers.get(ACCESS_HEADER)) {
    headers.set(ACCESS_HEADER, token);
  }
  if (headers.get(TRUSTED_USER_ID) && headers.get(TRUSTED_ROLE)) {
    return;
  }
  if (!token) {
    return;
  }

  const backend = resolveBackendUrl();
  const meResponse = await fetch(`${backend}/auth/me`, {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
    signal: AbortSignal.timeout(8_000),
  });
  if (!meResponse.ok) {
    return;
  }

  const me = (await meResponse.json()) as MeShape;
  if (me.userId) {
    headers.set(TRUSTED_USER_ID, me.userId);
  }
  if (me.role) {
    headers.set(TRUSTED_ROLE, me.role);
  }
  if (!headers.get(TRUSTED_LOCALE)) {
    headers.set(TRUSTED_LOCALE, "ka-GE");
  }
}