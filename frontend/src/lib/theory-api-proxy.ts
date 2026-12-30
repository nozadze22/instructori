import type { NextRequest } from "next/server";
import {
  LOCAL_THEORY_URL,
  PRODUCTION_THEORY_URL,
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

/** Server-side fetches (sitemap, generateMetadata) — same host resolution as the API proxy. */
export function resolveServerTheoryBaseUrl(): string {
  return resolveTheoryUrl();
}

function resolveTheoryUrl(): string {
  const onVercel = process.env.VERCEL === "1";
  const candidates = onVercel
    ? [
        process.env.THEORY_SERVICE_URL,
        process.env.NEXT_PUBLIC_THEORY_SERVICE_URL,
        PRODUCTION_THEORY_URL,
      ]
    : [
        process.env.THEORY_SERVICE_URL,
        process.env.NEXT_PUBLIC_THEORY_SERVICE_URL,
        LOCAL_THEORY_URL,
      ];

  for (const raw of candidates) {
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
  return onVercel ? PRODUCTION_THEORY_URL : LOCAL_THEORY_URL;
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

function upstreamPath(segments: string[]): string {
  const tail = segments.filter(Boolean).join("/");
  return tail ? `/api/${tail}` : "/api";
}

function isInternalTheoryPath(pathSegments: string[]): boolean {
  return pathSegments.some(
    (segment) => segment.trim().toLowerCase() === "internal",
  );
}

/** Proxy to theory microservice (`/api/theory/*` → `{THEORY}/api/*`). */
export async function proxyTheoryApiRequest(
  request: NextRequest,
  pathSegments: string[],
) {
  if (isInternalTheoryPath(pathSegments)) {
    return Response.json({ message: "Not found" }, { status: 404 });
  }

  try {
    const url = `${resolveTheoryUrl()}${upstreamPath(pathSegments)}${request.nextUrl.search}`;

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

    const upstream = await fetch(url, {
      method,
      headers,
      body,
      redirect: "manual",
      signal: AbortSignal.timeout(12_000),
    });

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
  } catch {
    const message =
      process.env.NODE_ENV === "development"
        ? "theory სერვისი მიუწვდომელია (127.0.0.1:4004)."
        : "თეორიის სერვისი ეშვება — სცადე ხელახლა.";
    return Response.json({ message }, { status: 502 });
  }
}