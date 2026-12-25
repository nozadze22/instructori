import type { AgentDefinition } from "../types/agent-definition.js";
import type { PromptRegistry } from "../registry/prompt-registry.js";

export function resolveSystemPrompt(
  agent: AgentDefinition,
  prompts: PromptRegistry,
): string {
  const parts = agent.execution.prompts;
  if (parts && parts.length > 0) {
    return parts
      .map((part) => prompts.getContent(part.id, part.version))
      .join("\n\n");
  }

  const promptId = agent.execution.promptId;
  const promptVersion = agent.execution.promptVersion;
  if (promptId && promptVersion) {
    return prompts.getContent(promptId, promptVersion);
  }
  return agent.instructions;
}