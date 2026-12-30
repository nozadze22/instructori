import { beforeEach, describe, expect, it } from "vitest";
import {
  ensurePlatformBootstrapped,
  resetPlatformBootstrapForTests,
} from "../../src/platform/bootstrap.js";
import { getPlatformRegistries, resetPlatformRegistriesForTests } from "../../src/core/platform.js";
import { instructoriAssistantAgent } from "../../src/agents/definitions/instructori-assistant.js";

describe("platform bootstrap", () => {
  beforeEach(() => {
    resetPlatformRegistriesForTests();
    resetPlatformBootstrapForTests();
  });

  it("registers instructori-assistant and platform tools", () => {
    ensurePlatformBootstrapped();
    const registries = getPlatformRegistries();
    expect(registries.agents.get(instructoriAssistantAgent.id).id).toBe(
      "instructori-assistant",
    );
    expect(registries.tools.has("platform.server_time")).toBe(true);
    expect(registries.tools.has("conversation.courtesy")).toBe(true);
    expect(registries.tools.has("theory.lookup")).toBe(true);
    expect(registries.tools.has("theory.overview")).toBe(true);
    expect(registries.prompts.list()).toHaveLength(9);
    expect(registries.models.resolveModelId("balanced")).toBeTruthy();
  });
});