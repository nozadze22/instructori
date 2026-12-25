import type { Tool } from "ai";
import { z } from "zod";
import type { InstructoriGateway } from "../interfaces/instructori-gateway.js";
import type { KnowledgeRetrievalService } from "../interfaces/knowledge-retrieval.js";
import type { AgentExecutionContext } from "./execution-context.js";

export const toolEffectSchema = z.enum(["read", "write", "destructive"]);

export type ToolEffect = z.infer<typeof toolEffectSchema>;

/** Application gateways — implement in adapters, not in the reusable core. */
export interface ToolGateways {
  clock: ClockGateway;
}

export interface ClockGateway {
  nowIso(): string;
}

export interface ToolFactoryDependencies {
  /** Trusted per-request identity and authorization (never from LLM tool args). */
  execution: AgentExecutionContext;
  gateways: ToolGateways;
  /** Instructori HTTP gateway (no direct DB). */
  instructori: InstructoriGateway;
  /** Knowledge base retrieval (RAG). */
  knowledge: KnowledgeRetrievalService;
  /** Log each tool invoke/result to the Worker console (dev default). */
  logToolCalls?: boolean;
}

export type PlatformTool = Tool;

export interface PlatformToolDefinition<
  TInput = unknown,
  TOutput = unknown,
> {
  id: string;
  description: string;
  inputSchema: z.ZodType<TInput>;
  outputSchema?: z.ZodType<TOutput>;
  effect: ToolEffect;
  requiredPermissions: readonly string[];
  requiresApproval: boolean;
  /** Build a request-scoped AI SDK tool bound to trusted context. */
  create(deps: ToolFactoryDependencies): PlatformTool;
}

export function hasPermissions(
  ctx: AgentExecutionContext,
  required: readonly string[],
): boolean {
  if (required.length === 0) {
    return true;
  }
  const granted = new Set(ctx.permissions);
  return required.every((p) => granted.has(p));
}