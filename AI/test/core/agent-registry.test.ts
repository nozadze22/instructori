import { describe, expect, it } from "vitest";
import { AgentRegistry } from "../../src/core/registry/agent-registry.js";
import type { AgentDefinition } from "../../src/core/types/agent-definition.js";

const baseAgent = {
  id: "demo-agent",
  version: "1.0.0",
  name: "Demo",
  description: "Demo agent",
  instructions: "Help.",
  modelProfile: "fast",
  allowedTools: [],
  execution: {},
  maxSteps: 3,
  temperature: 0.2,
} satisfies AgentDefinition;

describe("AgentRegistry", () => {
  it("registers and retrieves agents", () => {
    const registry = new AgentRegistry();
    registry.register(baseAgent);
    expect(registry.get("demo-agent").name).toBe("Demo");
    expect(registry.list()).toHaveLength(1);
  });

  it("rejects duplicate ids", () => {
    const registry = new AgentRegistry();
    registry.register(baseAgent);
    expect(() => registry.register(baseAgent)).toThrow(/already registered/);
  });

  it("validates schema", () => {
    const registry = new AgentRegistry();
    expect(() =>
      registry.register({ ...baseAgent, id: "INVALID_ID" }),
    ).toThrow(/Invalid agent definition/);
  });
});