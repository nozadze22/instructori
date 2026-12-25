import { describe, expect, it } from "vitest";
import { PromptRegistry } from "../../src/core/registry/prompt-registry.js";

describe("PromptRegistry", () => {
  it("stores versioned prompts", () => {
    const registry = new PromptRegistry();
    registry.register({
      id: "test.prompt",
      version: "1.0.0",
      content: "Hello",
    });
    expect(registry.getContent("test.prompt", "1.0.0")).toBe("Hello");
    expect(registry.listVersions("test.prompt")).toEqual(["1.0.0"]);
  });

  it("rejects invalid versions", () => {
    const registry = new PromptRegistry();
    expect(() =>
      registry.register({
        id: "bad",
        version: "v1",
        content: "x",
      }),
    ).toThrow(/Invalid prompt/);
  });
});