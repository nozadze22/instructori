import { describe, expect, it } from "vitest";
import { tool } from "ai";
import { z } from "zod";
import { AgentRegistry } from "../../src/core/registry/agent-registry.js";
import { ToolRegistry } from "../../src/core/registry/tool-registry.js";
import {
  buildAgentTools,
  ToolPolicyError,
} from "../../src/core/orchestration/tool-factory.js";
import type { AgentDefinition } from "../../src/core/types/agent-definition.js";
import type { AgentExecutionContext } from "../../src/core/types/execution-context.js";
import type { PlatformToolDefinition } from "../../src/core/types/tool.js";

const ctx: AgentExecutionContext = {
  requestId: "req-1",
  agentId: "demo",
  userId: "u1",
  locale: "ka-GE",
  role: "guest",
  permissions: ["ai:chat"],
  sessionId: "s1",
};

const restrictedTool = {
  id: "secure.tool",
  description: "needs extra permission",
  inputSchema: z.object({}),
  effect: "read",
  requiredPermissions: ["ai:tools:read"],
  requiresApproval: false,
  create: () => tool({ description: "secure", inputSchema: z.object({}) }),
} satisfies PlatformToolDefinition;

describe("buildAgentTools", () => {
  it("enforces permission policies", () => {
    const agent = {
      id: "demo",
      version: "1.0.0",
      name: "Demo",
      description: "d",
      instructions: "i",
      modelProfile: "fast",
      allowedTools: ["secure.tool"],
      execution: {},
      maxSteps: 2,
      temperature: 0,
    } satisfies AgentDefinition;

    const tools = new ToolRegistry();
    tools.register(restrictedTool);

    expect(() =>
      buildAgentTools({
        agent,
        deps: {
          execution: ctx,
          gateways: { clock: { nowIso: () => new Date().toISOString() } },
          instructori: {} as never,
          knowledge: {} as never,
        },
        tools,
      }),
    ).toThrow(ToolPolicyError);
  });

  it("creates tools when permissions match", () => {
    const agent = {
      id: "demo",
      version: "1.0.0",
      name: "Demo",
      description: "d",
      instructions: "i",
      modelProfile: "fast",
      allowedTools: ["secure.tool"],
      execution: {},
      maxSteps: 2,
      temperature: 0,
    } satisfies AgentDefinition;

    const tools = new ToolRegistry();
    tools.register(restrictedTool);
    const set = buildAgentTools({
      agent,
      deps: {
        execution: { ...ctx, permissions: ["ai:chat", "ai:tools:read"] },
        gateways: { clock: { nowIso: () => "2025-01-01T00:00:00.000Z" } },
        instructori: {} as never,
        knowledge: {} as never,
      },
      tools,
    });
    expect(set["secure.tool"]).toBeDefined();
  });

  it("rejects unknown tool ids on agents", () => {
    const registry = new AgentRegistry();
    const agent = {
      id: "demo",
      version: "1.0.0",
      name: "Demo",
      description: "d",
      instructions: "i",
      modelProfile: "fast",
      allowedTools: ["missing.tool"],
      execution: {},
      maxSteps: 2,
      temperature: 0,
    } satisfies AgentDefinition;
    registry.register(agent);

    expect(() =>
      buildAgentTools({
        agent,
        deps: {
          execution: ctx,
          gateways: { clock: { nowIso: () => new Date().toISOString() } },
          instructori: {} as never,
          knowledge: {} as never,
        },
        tools: new ToolRegistry(),
      }),
    ).toThrow(/unknown tool/);
  });
});