import { AgentRegistry } from "./registry/agent-registry.js";
import { ModelRegistry } from "./registry/model-registry.js";
import { PromptRegistry } from "./registry/prompt-registry.js";
import { ToolRegistry } from "./registry/tool-registry.js";

export type PlatformRegistries = {
  agents: AgentRegistry;
  tools: ToolRegistry;
  models: ModelRegistry;
  prompts: PromptRegistry;
};

let platformSingleton: PlatformRegistries | null = null;

/** Lazy singleton for Worker/DO runtime. Core remains free of global tool instances. */
export function getPlatformRegistries(): PlatformRegistries {
  if (!platformSingleton) {
    platformSingleton = {
      agents: new AgentRegistry(),
      tools: new ToolRegistry(),
      models: new ModelRegistry(),
      prompts: new PromptRegistry(),
    };
  }
  return platformSingleton;
}

export function resetPlatformRegistriesForTests(): void {
  platformSingleton = null;
}