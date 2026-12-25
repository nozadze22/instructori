import { type NextRequest } from "next/server";
import {
  aiWebSocketHost,
  aiWebSocketProtocol,
  resolvePublicAiServiceUrl,
} from "@/lib/ai-service-url";

const ACCESS_TOKEN_COOKIE = "access_token";

/** Returns a short-lived access token for WebSocket query auth (same-origin only). */
export async function GET(request: NextRequest) {
  const token = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value?.trim();
  if (!token) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  return Response.json({
    accessToken: token,
    wsHost: aiWebSocketHost(),
    wsProtocol: aiWebSocketProtocol(),
    aiBaseUrl: resolvePublicAiServiceUrl(),
  });
}