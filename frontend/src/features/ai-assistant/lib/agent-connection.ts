/** Wrangler DO class `InstructoriChatAgent` routes as `instructori-chat-agent` in URLs. */
export const INSTRUCTORI_CHAT_AGENT_SLUG = "instructori-chat-agent";

/** Same-origin agent base path (proxied to the Worker in `/api/ai/agents/...`). */
export function instructoriAgentBasePath(sessionId: string): string {
  return `/api/ai/agents/${INSTRUCTORI_CHAT_AGENT_SLUG}/${sessionId}`;
}

export function browserAgentHost(): string {
  if (typeof window === "undefined") {
    return "localhost:3001";
  }
  return window.location.host;
}

export function browserAgentWsProtocol(): "ws" | "wss" {
  if (typeof window === "undefined") {
    return "ws";
  }
  return window.location.protocol === "https:" ? "wss" : "ws";
}

export type BrowserAgentEndpoint = {
  host: string;
  protocol: "ws" | "wss";
  agent: string;
  name: string;
  basePath?: string;
};

/**
 * Local dev: WebSocket via Next rewrite often fails (HTTP 500, no 101).
 * Connect straight to wrangler `:8787`; HTTP API stays on `/api/ai/...`.
 */
function resolveDirectWorkerWs():
  | { host: string; protocol: "ws" | "wss" }
  | null {
  if (typeof window === "undefined") {
    return null;
  }
  if (window.location.protocol === "https:") {
    return null;
  }
  const disable = process.env.NEXT_PUBLIC_AI_DIRECT_WS?.trim().toLowerCase();
  if (disable === "0" || disable === "false") {
    return null;
  }
  const raw =
    process.env.NEXT_PUBLIC_AI_SERVICE_URL?.trim() || "http://127.0.0.1:8787";
  try {
    const url = new URL(raw);
    return {
      host: url.host,
      protocol: url.protocol === "https:" ? "wss" : "ws",
    };
  } catch {
    return { host: "127.0.0.1:8787", protocol: "ws" };
  }
}

export function resolveBrowserAgentEndpoint(
  sessionId: string,
): BrowserAgentEndpoint {
  const agent = INSTRUCTORI_CHAT_AGENT_SLUG;
  const direct = resolveDirectWorkerWs();
  if (direct) {
    return {
      host: direct.host,
      protocol: direct.protocol,
      agent,
      name: sessionId,
    };
  }
  return {
    host: browserAgentHost(),
    protocol: browserAgentWsProtocol(),
    basePath: instructoriAgentBasePath(sessionId),
    agent,
    name: sessionId,
  };
}