import { tool } from "ai";
import { z } from "zod";
import type { PlatformToolDefinition } from "../../core/types/tool.js";
import {
  theoryLookupInputSchema,
  theoryOverviewSchema,
} from "../../gateway/validation/request-validation.js";
import { runGatewayTool } from "./_tool-helpers.js";

const gatewayResultSchema = z.discriminatedUnion("ok", [
  z.object({ ok: z.literal(true), data: z.unknown() }),
  z.object({
    ok: z.literal(false),
    error: z.object({
      code: z.string(),
      message: z.string(),
      retryable: z.boolean(),
    }),
  }),
]);

const OVERVIEW_DESC =
  "Get published theory ticket counts and topic titles for a license category. Does not return questions or answers.";

const LOOKUP_DESC =
  "Look up at most 3 published theory questions. Use the question text, source id, or ticket number plus question number. Never ask for a whole ticket dump. Returns the official correct option and explanation when study is allowed.";

export const theoryOverviewTool: PlatformToolDefinition = {
  id: "theory.overview",
  description: OVERVIEW_DESC,
  inputSchema: theoryOverviewSchema,
  outputSchema: gatewayResultSchema,
  effect: "read",
  requiredPermissions: ["theory:read"],
  requiresApproval: false,
  create(deps) {
    return tool({
      description: OVERVIEW_DESC,
      inputSchema: theoryOverviewSchema,
      execute: async (raw) => {
        const input = theoryOverviewSchema.parse(raw);
        return runGatewayTool(undefined, () =>
          deps.instructori.theoryOverview(input),
        );
      },
    });
  },
};

export const theoryLookupTool: PlatformToolDefinition = {
  id: "theory.lookup",
  description: LOOKUP_DESC,
  inputSchema: theoryLookupInputSchema,
  outputSchema: gatewayResultSchema,
  effect: "read",
  requiredPermissions: ["theory:read"],
  requiresApproval: false,
  create(deps) {
    return tool({
      description: LOOKUP_DESC,
      inputSchema: theoryLookupInputSchema,
      execute: async (raw) => {
        return runGatewayTool(undefined, () =>
          deps.instructori.theoryLookup(raw),
        );
      },
    });
  },
};
