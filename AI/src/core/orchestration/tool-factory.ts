import type { ToolSet } from "ai";
import type { AgentDefinition } from "../types/agent-definition.js";
import { AgentRegistryError } from "../registry/agent-registry.js";
import type { ToolRegistry } from "../registry/tool-registry.js";
import {
  hasPermissions,
  type PlatformToolDefinition,
  type ToolFactoryDependencies,
} from "../types/tool.js";
import { instrumentToolForLogging } from "./instrument-tool.js";

export class ToolPolicyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ToolPolicyError";
  }
}

export type BuildToolsOptions = {
  agent: AgentDefinition;
  deps: ToolFactoryDependencies;
  tools: ToolRegistry;
};

function validateAgentTools(
  agent: AgentDefinition,
  tools: ToolRegistry,
): void {
  for (const toolId of agent.allowedTools) {
    if (!tools.has(toolId)) {
      throw new AgentRegistryError(
        `Agent "${agent.id}" references unknown tool "${toolId}"`,
      );
    }
  }
}

function assertToolPolicy(
  definition: PlatformToolDefinition,
  deps: ToolFactoryDependencies,
): void {
  if (!hasPermissions(deps.execution, definition.requiredPermissions)) {
    throw new ToolPolicyError(
      `Missing permissions for tool "${definition.id}": requires ${definition.requiredPermissions.join(", ")}`,
    );
  }
}

/**
 * Create a request-scoped AI SDK tool map for an agent.
 * Never caches tools at module scope — each chat turn gets fresh instances.
 */
export function buildAgentTools(options: BuildToolsOptions): ToolSet {
  const { agent, deps, tools } = options;
  validateAgentTools(agent, tools);

  const set: ToolSet = {};
  for (const toolId of agent.allowedTools) {
    const definition = tools.get(toolId);
    assertToolPolicy(definition, deps);
    let instance = definition.create(deps);
    if (deps.logToolCalls) {
      instance = instrumentToolForLogging(toolId, instance, {
        requestId: deps.execution.requestId,
        sessionId: deps.execution.sessionId,
      });
    }
    set[toolId] = instance;
  }
  return set;
}

export function listAllowedToolMetadata(
  agent: AgentDefinition,
  tools: ToolRegistry,
) {
  return agent.allowedTools.map((id) => {
    const t = tools.get(id);
    return {
      id: t.id,
      effect: t.effect,
      requiredPermissions: t.requiredPermissions,
      requiresApproval: t.requiresApproval,
    };
  });
}