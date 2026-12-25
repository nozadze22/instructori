import type { ToolRegistry } from "../core/registry/tool-registry.js";
import { conversationCourtesyTool } from "./conversation-courtesy-tool.js";
import { knowledgeSearchTool } from "./knowledge/knowledge-search-tool.js";
import { platformServerTimeTool } from "./platform-server-time.js";

const definitions = [
  conversationCourtesyTool,
  platformServerTimeTool,
  knowledgeSearchTool,
];

export function registerPlatformTools(registry: ToolRegistry): void {
  for (const def of definitions) {
    if (!registry.has(def.id)) {
      registry.register(def);
    }
  }
}