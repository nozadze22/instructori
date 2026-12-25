import type { PlatformToolDefinition } from "../types/tool.js";

export class ToolRegistryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ToolRegistryError";
  }
}

export class ToolRegistry {
  private readonly tools = new Map<string, PlatformToolDefinition>();

  register(definition: PlatformToolDefinition): void {
    if (!definition.id.trim()) {
      throw new ToolRegistryError("Tool id is required");
    }
    if (this.tools.has(definition.id)) {
      throw new ToolRegistryError(
        `Tool "${definition.id}" is already registered`,
      );
    }
    this.tools.set(definition.id, definition);
  }

  get(id: string): PlatformToolDefinition {
    const tool = this.tools.get(id);
    if (!tool) {
      throw new ToolRegistryError(`Tool "${id}" is not registered`);
    }
    return tool;
  }

  has(id: string): boolean {
    return this.tools.has(id);
  }

  list(): PlatformToolDefinition[] {
    return [...this.tools.values()].sort((a, b) =>
      a.id.localeCompare(b.id),
    );
  }
}