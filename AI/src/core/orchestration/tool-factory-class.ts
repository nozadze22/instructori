import type { AgentDefinition } from "../types/agent-definition.js";
import type { ToolRegistry } from "../registry/tool-registry.js";
import type { ToolFactoryDependencies } from "../types/tool.js";
import { buildAgentTools } from "./tool-factory.js";
import type { ToolSet } from "ai";

/** Request-scoped contextual tool builder (no global authenticated tool instances). */
export class ToolFactory {
  constructor(private readonly registry: ToolRegistry) {}

  createForAgent(
    agent: AgentDefinition,
    deps: ToolFactoryDependencies,
  ): ToolSet {
    return buildAgentTools({
      agent,
      deps,
      tools: this.registry,
    });
  }
}