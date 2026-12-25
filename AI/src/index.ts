import { routeAgentRequest } from "agents";
import { handlePublicApi } from "./api/public-router.js";
import { InstructoriChatAgent } from "./agents/instructori-chat-agent.js";
import type { WorkerEnv } from "./env.js";
import {
  attachAuthFromRequest,
  enforceBodySizeLimit,
  getRequestId,
  isInternalOnlyPath,
  isPublicApiPath,
  requireInternalAccess,
} from "./http/request-context.js";
import { handleCorsPreflight, withCors } from "./http/cors.js";
import { RedisClient } from "./infra/redis.js";
import { checkRateLimit } from "./infra/rate-limit.js";
import { handleAiTest } from "./routes/ai-test.js";
import { handleHealth } from "./routes/health.js";
import { handleKnowledgeIngest } from "./routes/knowledge-ingest.js";
import { logEvent } from "./observability/logger.js";

export { InstructoriChatAgent };

export default {
  async fetch(
    request: Request,
    env: WorkerEnv,
    ctx: ExecutionContext,
  ): Promise<Response> {
    const started = Date.now();
    const requestId = getRequestId(request);
    const url = new URL(request.url);

    const preflight = handleCorsPreflight(request, env);
    if (preflight) {
      return preflight;
    }

    const bodyLimit = await enforceBodySizeLimit(request);
    if (bodyLimit) {
      return withCors(request, env, bodyLimit);
    }

    const redis = RedisClient.fromEnv(env);
    const rate = await checkRateLimit({
      redis,
      key: `ai:rl:${url.pathname.split("/")[1] ?? "root"}:${request.headers.get("cf-connecting-ip") ?? "local"}`,
      limit: Number(env.AI_RATE_LIMIT_PER_MINUTE ?? 120),
      windowSec: 60,
    });
    if (!rate.allowed) {
      const res = Response.json(
        { error: "Rate limit exceeded", retryAfterSec: rate.retryAfterSec },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSec) },
        },
      );
      return withCors(request, env, res);
    }

    const authedRequest = attachAuthFromRequest(request);

    let response: Response;

    try {
      if (url.pathname === "/health" && request.method === "GET") {
        response = await handleHealth(env, ctx);
      } else if (isPublicApiPath(url.pathname)) {
        response = await handlePublicApi(authedRequest, env, requestId);
      } else if (isInternalOnlyPath(url.pathname)) {
        if (!requireInternalAccess(request, env)) {
          response = Response.json({ error: "Forbidden" }, { status: 403 });
        } else if (url.pathname === "/api/knowledge/ingest") {
          response = await handleKnowledgeIngest(request, env, ctx);
        } else {
          response = await handleAiTest(request, env);
        }
      } else {
        const agentResponse = await routeAgentRequest(authedRequest, env);
        response =
          agentResponse ?? new Response("Not found", { status: 404 });
      }
    } catch (err) {
      logEvent("error", "worker.unhandled", {
        requestId,
        detail: err instanceof Error ? err.message : "unknown",
      });
      response = Response.json(
        { error: "Internal server error", requestId },
        { status: 500 },
      );
    }

    logEvent("info", "request.completed", {
      requestId,
      path: url.pathname,
      status: response.status,
      durationMs: Date.now() - started,
    });

    // Recreating a 101 Response drops `response.webSocket` — miniflare then
    // turns the upgrade into HTTP 500. Return the original handshake as-is.
    if (isWebSocketUpgradeResponse(request, response)) {
      return response;
    }

    const headers = new Headers(response.headers);
    headers.set("x-request-id", requestId);
    const withRequestId = new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });

    return withCors(request, env, withRequestId);
  },
} satisfies ExportedHandler<WorkerEnv>;

function isWebSocketUpgradeResponse(
  request: Request,
  response: Response,
): boolean {
  if (response.status === 101) {
    return true;
  }
  if (response.webSocket) {
    return true;
  }
  const upgrade = request.headers.get("Upgrade")?.toLowerCase();
  return upgrade === "websocket";
}