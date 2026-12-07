/** Rewrite Fly/API Set-Cookie for the browser origin (Vercel app host). */
export function normalizeSetCookieForApp(header: string): string {
  return header
    .replace(/;\s*Domain=[^;]*/gi, "")
    .replace(/;\s*SameSite=None/gi, "; SameSite=Lax");
}

/** Collect Set-Cookie from upstream fetch (Node/undici + older fallbacks). */
export function readUpstreamSetCookies(headers: Headers): string[] {
  if (typeof headers.getSetCookie === "function") {
    const list = headers.getSetCookie();
    if (list.length > 0) {
      return list;
    }
  }

  const single = headers.get("set-cookie");
  return single ? [single] : [];
}

export function appendUpstreamCookies(
  upstream: Response,
  responseHeaders: Headers,
): void {
  for (const cookie of readUpstreamSetCookies(upstream.headers)) {
    responseHeaders.append("set-cookie", normalizeSetCookieForApp(cookie));
  }
}