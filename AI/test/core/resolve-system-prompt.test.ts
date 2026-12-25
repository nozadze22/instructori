import { describe, expect, it } from "vitest";
import { PromptRegistry } from "../../src/core/registry/prompt-registry.js";
import { resolveSystemPrompt } from "../../src/core/orchestration/resolve-system-prompt.js";
import type { AgentDefinition } from "../../src/core/types/agent-definition.js";

describe("resolveSystemPrompt", () => {
  it("uses prompt registry when configured", () => {
    const prompts = new PromptRegistry();
    prompts.register({
      id: "agent.system",
      version: "1.0.0",
      content: "From registry",
    });

    const agent = {
      id: "x",
      version: "1.0.0",
      name: "X",
      description: "d",
      instructions: "Inline",
      modelProfile: "fast",
      allowedTools: [],
      execution: { promptId: "agent.system", promptVersion: "1.0.0" },
      maxSteps: 1,
      temperature: 0,
    } satisfies AgentDefinition;

    expect(resolveSystemPrompt(agent, prompts)).toBe("From registry");
  });

  it("falls back to inline instructions", () => {
    const prompts = new PromptRegistry();
    const agent = {
      id: "x",
      version: "1.0.0",
      name: "X",
      description: "d",
      instructions: "Inline only",
      modelProfile: "fast",
      allowedTools: [],
      execution: {},
      maxSteps: 1,
      temperature: 0,
    } satisfies AgentDefinition;

    expect(resolveSystemPrompt(agent, prompts)).toBe("Inline only");
  });

  it("joins ordered prompt fragments", () => {
    const prompts = new PromptRegistry();
    prompts.register({
      id: "agent.identity",
      version: "1.0.0",
      content: "Identity",
    });
    prompts.register({
      id: "agent.safety",
      version: "1.0.0",
      content: "Safety",
    });

    const agent = {
      id: "x",
      version: "1.0.0",
      name: "X",
      description: "d",
      instructions: "Inline",
      modelProfile: "fast",
      allowedTools: [],
      execution: {
        prompts: [
          { id: "agent.identity", version: "1.0.0" },
          { id: "agent.safety", version: "1.0.0" },
        ],
      },
      maxSteps: 1,
      temperature: 0,
    } satisfies AgentDefinition;

    expect(resolveSystemPrompt(agent, prompts)).toBe("Identity\n\nSafety");
  });
});