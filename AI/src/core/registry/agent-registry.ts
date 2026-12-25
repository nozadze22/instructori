import {
  agentDefinitionSchema,
  type AgentDefinition,
} from "../types/agent-definition.js";

export class AgentRegistryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AgentRegistryError";
  }
}

export class AgentRegistry {
  private readonly agents = new Map<string, AgentDefinition>();

  register(definition: AgentDefinition): void {
    const parsed = agentDefinitionSchema.safeParse(definition);
    if (!parsed.success) {
      throw new AgentRegistryError(
        `Invalid agent definition "${definition.id}": ${parsed.error.message}`,
      );
    }

    const key = definition.id;
    if (this.agents.has(key)) {
      throw new AgentRegistryError(
        `Agent "${key}" is already registered`,
      );
    }

    this.agents.set(key, parsed.data);
  }

  get(id: string): AgentDefinition {
    const agent = this.agents.get(id);
    if (!agent) {
      throw new AgentRegistryError(`Agent "${id}" is not registered`);
    }
    return agent;
  }

  has(id: string): boolean {
    return this.agents.has(id);
  }

  list(): AgentDefinition[] {
    return [...this.agents.values()].sort((a, b) =>
      a.id.localeCompare(b.id),
    );
  }
}