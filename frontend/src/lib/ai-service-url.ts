import {
  LOCAL_APP_URL,
  PRODUCTION_APP_URL,
} from "@/lib/site-config";

export const LOCAL_AI_SERVICE_URL = "http://127.0.0.1:8787";

/** Production Worker URL — set `AI_SERVICE_URL` in Vercel/Cloudflare when deployed. */
export const PRODUCTION_AI_SERVICE_URL =
  process.env.NEXT_PUBLIC_AI_SERVICE_URL?.trim() ||
  "https://instructori-ai.workers.dev";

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

/** Server-side proxy target (HTTP API to the AI Worker). */
export function resolveAiServiceUrl(): string {
  const onVercel = process.env.VERCEL === "1";
  for (const raw of [
    process.env.AI_SERVICE_URL,
    process.env.NEXT_PUBLIC_AI_SERVICE_URL,
    onVercel ? PRODUCTION_AI_SERVICE_URL : LOCAL_AI_SERVICE_URL,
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
  return onVercel ? PRODUCTION_AI_SERVICE_URL : LOCAL_AI_SERVICE_URL;
}

/** Browser WebSocket + direct agent HTTP (must be reachable from the client). */
export function resolvePublicAiServiceUrl(): string {
  const fromEnv = process.env.NEXT_PUBLIC_AI_SERVICE_URL?.trim();
  if (fromEnv && /^https?:\/\//i.test(fromEnv)) {
    return fromEnv.replace(/\/$/, "");
  }
  if (typeof window !== "undefined") {
    return LOCAL_AI_SERVICE_URL;
  }
  return resolveAiServiceUrl();
}

export function aiWebSocketHost(): string {
  const base = resolvePublicAiServiceUrl();
  const url = new URL(base);
  return url.host;
}

export function aiWebSocketProtocol(): "ws" | "wss" {
  return resolvePublicAiServiceUrl().startsWith("https") ? "wss" : "ws";
}

/** Same-origin app URL used when embedding credentials in WS query (dev). */
export function aiAppOriginFallback(): string {
  return typeof window !== "undefined"
    ? window.location.origin
    : LOCAL_APP_URL ?? PRODUCTION_APP_URL;
}