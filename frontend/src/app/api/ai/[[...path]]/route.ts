import { type NextRequest } from "next/server";
import { attachAiProxyTrustedHeaders } from "@/lib/ai-proxy-trusted-headers";
import { resolveAiServiceUrl } from "@/lib/ai-service-url";

const FORWARD_REQUEST_HEADERS = new Set([
  "accept",
  "authorization",
  "content-type",
  "cookie",
  "x-instructori-request-id",
  "x-instructori-locale",
  "x-instructori-access-token",
  "x-instructori-user-id",
  "x-instructori-role",
  "x-instructori-session-id",
]);

function upstreamPath(segments: string[] | undefined): string {
  const parts = (segments ?? []).filter(Boolean);
  if (parts[0] === "agents") {
    return `/agents/${parts.slice(1).join("/")}`;
  }
  return parts.length > 0 ? `/api/${parts.join("/")}` : "/api/v1/health";
}

export const maxDuration = 60;

async function proxy(
  request: NextRequest,
  context: { params: Promise<{ path?: string[] }> },
) {
  try {
    const { path } = await context.params;
    const url = `${resolveAiServiceUrl()}${upstreamPath(path)}${request.nextUrl.search}`;

    const headers = new Headers();
    request.headers.forEach((value, key) => {
      if (FORWARD_REQUEST_HEADERS.has(key.toLowerCase())) {
        headers.set(key, value);
      }
    });
    await attachAiProxyTrustedHeaders(headers, request);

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
      signal: AbortSignal.timeout(55_000),
    });

    const responseHeaders = new Headers();
    const contentType = upstream.headers.get("content-type");
    if (contentType) {
      responseHeaders.set("content-type", contentType);
    }
    const requestId = upstream.headers.get("x-request-id");
    if (requestId) {
      responseHeaders.set("x-request-id", requestId);
    }

    return new Response(upstream.body, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch (error) {
    const detail =
      error instanceof Error ? error.message : "ai proxy failed";
    return Response.json(
      {
        message: "AI ასისტენტი დროებით მიუწვდომელია.",
        detail:
          process.env.NODE_ENV === "development"
            ? detail
            : undefined,
        upstream: resolveAiServiceUrl(),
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