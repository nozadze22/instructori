import { tool } from "ai";
import { z } from "zod";
import type { PlatformToolDefinition } from "../core/types/tool.js";

const inputSchema = z.object({
  label: z
    .string()
    .max(64)
    .optional()
    .describe("Optional label included in the response"),
});

const outputSchema = z.object({
  iso: z.string(),
  userId: z.string(),
  locale: z.string(),
  label: z.string().optional(),
});

const TOOL_DESCRIPTION =
  "Returns the trusted server UTC timestamp and requester locale (read-only diagnostic).";

export const platformServerTimeTool: PlatformToolDefinition<
  z.infer<typeof inputSchema>,
  z.infer<typeof outputSchema>
> = {
  id: "platform.server_time",
  description: TOOL_DESCRIPTION,
  inputSchema,
  outputSchema,
  effect: "read",
  requiredPermissions: ["ai:tools:read"],
  requiresApproval: false,
  create(deps) {
    const { execution, gateways } = deps;
    return tool({
      description: TOOL_DESCRIPTION,
      inputSchema,
      execute: async (input) => {
        const parsedIn = inputSchema.parse(input);
        const result = {
          iso: gateways.clock.nowIso(),
          userId: execution.userId,
          locale: execution.locale,
          ...(parsedIn.label !== undefined ? { label: parsedIn.label } : {}),
        };
        return outputSchema.parse(result);
      },
    });
  },
};