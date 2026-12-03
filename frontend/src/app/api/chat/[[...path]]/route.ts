import { type NextRequest } from "next/server";
import {
  LOCAL_CHAT_URL,
  PRODUCTION_CHAT_URL,
} from "@/lib/site-config";

function isBlockedHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (host === "localhost" || host === "127.0.0.1" || host === "::1") {
    return true;
  }
  if (host.endsWith(".internal") || host.endsWith(".local")) return true;
  if (/^(10|192\.168|172\.(1[6-9]|2\d|3[01]))\./.test(host)) {
    return true;
  }
  return false;
}

function resolveChatUrl(): string {
  const onVercel = process.env.VERCEL === "1";
  for (const raw of [
    process.env.CHAT_SERVICE_URL,
    process.env.NEXT_PUBLIC_CHAT_SERVICE_URL,
    PRODUCTION_CHAT_URL,
  ]) {
    const value = raw?.trim().replace(/\/$/, "") ?? "";
    if (!/^https?:\/\//i.test(value)) continue;
    if (onVercel) {
      try {
        if (isBlockedHost(new URL(value).hostname)) continue;
      } catch {
        continue;
      }
    }
    return value;
  }
  return onVercel ? PRODUCTION_CHAT_URL : LOCAL_CHAT_URL;
}

const FORWARD_REQUEST_HEADERS = new Set([
  "accept",
  "authorization",
  "content-type",
  "cookie",
]);

function appCookie(header: string): string {
  return header
    .replace(/;\s*Domain=[^;]*/gi, "")
    .replace(/;\s*SameSite=None/gi, "; SameSite=Lax");
}

function upstreamPath(segments: string[] | undefined): string {
  const tail = (segments ?? []).filter(Boolean).join("/");
  return tail ? `/chat/${tail}` : "/chat";
}

/** Vercel: allow cold-start retries when Fly machine wakes from stop. */
export const maxDuration = 60;

const WAKE_RETRY_STATUS = new Set([502, 503, 504]);
/** Fit inside Vercel Hobby ≈10s function limit while still retrying cold start. */
const WAKE_ATTEMPTS = 2;
const WAKE_PAUSE_MS = 800;
const UPSTREAM_TIMEOUT_MS = 4_200;

async function wakeChatMachine(baseUrl: string): Promise<void> {
  try {
    await fetch(`${baseUrl}/`, {
      method: "GET",
      signal: AbortSignal.timeout(2_500),
    });
  } catch {
    /* triggers Fly auto_start; best-effort */
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function proxy(
  request: NextRequest,
  context: { params: Promise<{ path?: string[] }> },
) {
  try {
    const { path } = await context.params;
    const url = `${resolveChatUrl()}${upstreamPath(path)}${request.nextUrl.search}`;

    const headers = new Headers();
    request.headers.forEach((value, key) => {
      if (FORWARD_REQUEST_HEADERS.has(key.toLowerCase())) {
        headers.set(key, value);
      }
    });

    const method = request.method;
    const body =
      method === "GET" || method === "HEAD"
        ? undefined
        : await request.arrayBuffer();

    const retryWake =
      method === "GET" || method === "HEAD" || method === "OPTIONS";
    let upstream: Response | null = null;

    const chatBase = resolveChatUrl();
    if (retryWake) {
      await wakeChatMachine(chatBase);
    }

    for (let attempt = 0; attempt < WAKE_ATTEMPTS; attempt++) {
      try {
        upstream = await fetch(url, {
          method,
          headers,
          body,
          redirect: "manual",
          signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
        });
      } catch {
        if (attempt < WAKE_ATTEMPTS - 1) {
          await sleep(WAKE_PAUSE_MS);
          continue;
        }
        throw new Error("chat upstream unreachable");
      }

      if (
        retryWake &&
        WAKE_RETRY_STATUS.has(upstream.status) &&
        attempt < WAKE_ATTEMPTS - 1
      ) {
        await sleep(WAKE_PAUSE_MS);
        continue;
      }
      break;
    }

    if (!upstream) {
      throw new Error("chat proxy failed");
    }

    const responseHeaders = new Headers();
    const contentType = upstream.headers.get("content-type");
    if (contentType) {
      responseHeaders.set("content-type", contentType);
    }

    for (const cookie of upstream.headers.getSetCookie()) {
      responseHeaders.append("set-cookie", appCookie(cookie));
    }

    return new Response(upstream.body, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch (error) {
    const detail =
      error instanceof Error ? error.message : "chat proxy failed";
    const message =
      process.env.NODE_ENV === "development"
        ? "chat სერვისი მიუწვდომელია (127.0.0.1:4003)."
        : "ჩატის სერვისი ეშვება — სცადე ხელახლა 10–20 წამში.";

    return Response.json(
      {
        message,
        detail,
        wake: true,
        upstream: resolveChatUrl(),
      },
      { status: 502 },
    );
  }
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
export const HEAD = proxy;
export const OPTIONS = proxy;
