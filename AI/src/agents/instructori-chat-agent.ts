import { instructoriAssistantAgent } from "./definitions/instructori-assistant.js";
import { PlatformChatAgent } from "../runtime/cloudflare/platform-chat-agent.js";

/**
 * Cloudflare Durable Object entry for the default `instructori-assistant` agent.
 * Wrangler binding name remains `InstructoriChatAgent` for Phase 1 compatibility.
 *
 * Auth runs on each chat turn in `PlatformChatAgent` (not on WebSocket `onConnect`) so
 * local wrangler/miniflare can complete the WS 101 handshake.
 */
export class InstructoriChatAgent extends PlatformChatAgent {
  protected getPlatformAgentId(): string {
    return instructoriAssistantAgent.id;
  }
}