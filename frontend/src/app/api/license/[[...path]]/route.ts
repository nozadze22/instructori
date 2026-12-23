import { type NextRequest } from "next/server";
import {
  LOCAL_LICENSE_URL,
  PRODUCTION_LICENSE_URL,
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

function resolveLicenseUrl(): string {
  const onVercel = process.env.VERCEL === "1";
  const candidates = onVercel
    ? [
        process.env.LICENSE_SERVICE_URL,
        process.env.NEXT_PUBLIC_LICENSE_SERVICE_URL,
        PRODUCTION_LICENSE_URL,
      ]
    : [
        process.env.LICENSE_SERVICE_URL,
        process.env.NEXT_PUBLIC_LICENSE_SERVICE_URL,
        LOCAL_LICENSE_URL,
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
  return onVercel ? PRODUCTION_LICENSE_URL : LOCAL_LICENSE_URL;
}

function upstreamPath(segments: string[] | undefined): string {
  const tail = (segments ?? []).filter(Boolean).join("/");
  return tail ? `/${tail}` : "/";
}

export const maxDuration = 60;

async function proxy(
  request: NextRequest,
  context: { params: Promise<{ path?: string[] }> },
) {
  try {
    const { path } = await context.params;
    const url = `${resolveLicenseUrl()}${upstreamPath(path)}${request.nextUrl.search}`;

    const headers = new Headers();
    request.headers.forEach((value, key) => {
      if (key.toLowerCase() === "accept" || key.toLowerCase() === "content-type") {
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
      signal: AbortSignal.timeout(25_000),
    });

    const responseHeaders = new Headers();
    const contentType = upstream.headers.get("content-type");
    if (contentType) {
      responseHeaders.set("content-type", contentType);
    }

    return new Response(upstream.body, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch {
    const message =
      process.env.NODE_ENV === "development"
        ? "license სერვისი მიუწვდომელია (127.0.0.1:4005)."
        : "გამოცდის ადგილების სერვისი დროებით მიუწვდომელია.";
    return Response.json({ message }, { status: 502 });
  }
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
export const HEAD = proxy;
export const OPTIONS = proxy;