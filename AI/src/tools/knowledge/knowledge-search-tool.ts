import { tool } from "ai";
import { z } from "zod";
import { KNOWLEDGE_SOURCE_CATEGORIES } from "../../core/interfaces/knowledge-retrieval.js";
import type { PlatformToolDefinition } from "../../core/types/tool.js";
import { runGatewayTool } from "../instructori/_tool-helpers.js";

const inputSchema = z.object({
  query: z
    .string()
    .min(2)
    .max(2000)
    .describe(
      "Search text in Georgian when the user writes in Georgian (e.g. STOP ნიშანი, წითელი შუქი).",
    ),
  topK: z.number().int().min(1).max(10).optional(),
  category: z.enum(KNOWLEDGE_SOURCE_CATEGORIES).optional(),
  locale: z
    .string()
    .min(2)
    .max(16)
    .optional()
    .describe("Use ka-GE for Georgian platform content."),
  documentSlug: z.string().min(2).max(120).optional(),
});

const DESC =
  "Semantic search over the Instructori AI knowledge base (theory, signs, rules). Use Georgian queries for Georgian users. Returns ranked chunks and sources.";

export const knowledgeSearchTool: PlatformToolDefinition = {
  id: "knowledge.search",
  description: DESC,
  inputSchema,
  effect: "read",
  requiredPermissions: ["knowledge:read"],
  requiresApproval: false,
  create(deps) {
    return tool({
      description: DESC,
      inputSchema,
      execute: async (raw) => {
        const input = inputSchema.parse(raw);
        return runGatewayTool(undefined, () => deps.knowledge.search(input));
      },
    });
  },
};