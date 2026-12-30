import {
  handleCreateConversation,
  handleGetConversation,
  handleListConversations,
  handlePatchConversation,
} from "./v1/conversations.js";
import { handleAdminKnowledgeRoute } from "./v1/admin-knowledge.js";
import type { WorkerEnv } from "../env.js";
import { GatewayError } from "../gateway/errors/gateway-errors.js";
import { mapErrorForAgent } from "../gateway/errors/error-mapping.js";
import { logEvent } from "../observability/logger.js";

const DEFAULT_AGENT_ID = "instructori-assistant";

export async function handlePublicApi(
  request: Request,
  env: WorkerEnv,
  requestId: string,
): Promise<Response> {
  const url = new URL(request.url);
  const segments = url.pathname.split("/").filter(Boolean);

  if (segments[0] !== "api" || segments[1] !== "v1") {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  const resource = segments[2];
  const agentId =
    url.searchParams.get("agentId")?.trim() || DEFAULT_AGENT_ID;

  try {
    if (resource === "conversations") {
      if (segments.length === 3 && request.method === "GET") {
        return await handleListConversations(request, env, agentId);
      }
      if (segments.length === 3 && request.method === "POST") {
        return await handleCreateConversation(request, env, agentId);
      }
      if (segments.length === 4 && request.method === "GET") {
        const sessionId = decodeURIComponent(segments[3]!);
        return await handleGetConversation(request, env, agentId, sessionId);
      }
      if (segments.length === 4 && request.method === "PATCH") {
        const sessionId = decodeURIComponent(segments[3]!);
        return await handlePatchConversation(request, env, agentId, sessionId);
      }
    }

    if (resource === "health" && request.method === "GET") {
      return Response.json({
        ok: true,
        service: "instructori-ai-public",
        requestId,
      });
    }

    if (resource === "admin" && segments[3] === "knowledge") {
      return await handleAdminKnowledgeRoute(request, env, agentId, segments);
    }

    return Response.json({ error: "Not found" }, { status: 404 });
  } catch (err) {
    const safe = mapErrorForAgent(err);
    const status =
      err instanceof GatewayError
        ? err.code === "UNAUTHORIZED"
          ? 401
          : err.code === "NOT_FOUND"
            ? 404
            : err.code === "FORBIDDEN"
              ? 403
              : err.code === "NETWORK" || err.code === "BACKEND_UNAVAILABLE"
                ? 503
                : err.status ?? 400
        : 500;
    logEvent("warn", "public_api.error", {
      requestId,
      code: safe.code,
      path: url.pathname,
      detail: err instanceof Error ? err.message.slice(0, 200) : undefined,
    });
    return Response.json({ error: safe, requestId }, { status });
  }
}