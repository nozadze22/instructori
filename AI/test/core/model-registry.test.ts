import { describe, expect, it } from "vitest";
import { ModelRegistry } from "../../src/core/registry/model-registry.js";

describe("ModelRegistry", () => {
  it("resolves workers AI model ids from profiles", () => {
    const registry = new ModelRegistry();
    registry.register({
      id: "fast",
      description: "fast",
      workersAiModelId: "@cf/meta/llama-3.1-8b-instruct-fp8-fast",
      openaiModelId: "gpt-4o-mini",
      groqModelId: "openai/gpt-oss-20b",
    });
    expect(registry.resolveModelId("fast")).toContain("@cf/");
  });

  it("prevents duplicate profiles", () => {
    const registry = new ModelRegistry();
    const profile = {
      id: "balanced" as const,
      description: "balanced",
      workersAiModelId: "@cf/zai-org/glm-4.7-flash",
      openaiModelId: "gpt-4o-mini",
      groqModelId: "openai/gpt-oss-20b",
    };
    registry.register(profile);
    expect(() => registry.register(profile)).toThrow(/already registered/);
  });
});