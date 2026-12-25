import { describe, expect, it } from "vitest";
import { tool } from "ai";
import { z } from "zod";
import { ToolRegistry } from "../../src/core/registry/tool-registry.js";
import type { PlatformToolDefinition } from "../../src/core/types/tool.js";

const demoTool = {
  id: "demo.tool",
  description: "demo",
  inputSchema: z.object({}),
  effect: "read",
  requiredPermissions: [],
  requiresApproval: false,
  create: () => tool({ description: "demo", inputSchema: z.object({}) }),
} satisfies PlatformToolDefinition;

describe("ToolRegistry", () => {
  it("registers tools", () => {
    const registry = new ToolRegistry();
    registry.register(demoTool);
    expect(registry.get("demo.tool").effect).toBe("read");
  });

  it("rejects duplicates", () => {
    const registry = new ToolRegistry();
    registry.register(demoTool);
    expect(() => registry.register(demoTool)).toThrow(/already registered/);
  });
});