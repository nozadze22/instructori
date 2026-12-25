import { z } from "zod";
import type { ModelProfileId } from "./model-profile.js";

export const agentPromptRefSchema = z.object({
  id: z.string().min(1),
  version: z.string().regex(/^\d+\.\d+\.\d+$/),
});

export const agentExecutionConfigSchema = z.object({
  /** When true, tool errors end the turn instead of letting the model recover. */
  stopOnToolError: z.boolean().optional(),
  /** Optional prompt registry id; overrides inline `instructions` when set. */
  promptId: z.string().min(1).optional(),
  /** Required when `promptId` is set. Semver-style `major.minor.patch`. */
  promptVersion: z
    .string()
    .regex(/^\d+\.\d+\.\d+$/)
    .optional(),
  /** Ordered prompt fragments composed into one system prompt. */
  prompts: z.array(agentPromptRefSchema).min(1).optional(),
});

export type AgentExecutionConfig = z.infer<typeof agentExecutionConfigSchema>;

export const agentDefinitionSchema = z
  .object({
    id: z
      .string()
      .min(1)
      .regex(/^[a-z][a-z0-9-]*$/),
    version: z.string().regex(/^\d+\.\d+\.\d+$/),
    name: z.string().min(1),
    description: z.string().min(1),
    /** Default system instructions when no promptId is configured. */
    instructions: z.string().min(1),
    modelProfile: z.enum(["fast", "balanced", "multilingual"]),
    allowedTools: z.array(z.string().min(1)),
    execution: agentExecutionConfigSchema.default({}),
    maxSteps: z.number().int().min(1).max(32),
    temperature: z.number().min(0).max(2),
  })
  .superRefine((value, ctx) => {
    if (value.execution.promptId && !value.execution.promptVersion) {
      ctx.addIssue({
        code: "custom",
        message: "promptVersion is required when promptId is set",
        path: ["execution", "promptVersion"],
      });
    }
  });

export type AgentDefinition = z.infer<typeof agentDefinitionSchema>;

export type RegisteredAgentDefinition = AgentDefinition & {
  modelProfile: ModelProfileId;
};