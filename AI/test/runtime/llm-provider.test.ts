import { describe, expect, it } from "vitest";
import {
  resolveChatModelId,
  resolveLlmProviderId,
} from "../../src/runtime/llm/llm-provider.js";
import type { WorkerEnv } from "../../src/env.js";
import { ensurePlatformBootstrapped } from "../../src/platform/bootstrap.js";

ensurePlatformBootstrapped();

const base = {
  ENVIRONMENT: "test",
} as unknown as WorkerEnv;

describe("resolveLlmProviderId", () => {
  it("prefers OpenAI when API key is set", () => {
    expect(
      resolveLlmProviderId({
        ...base,
        OPENAI_API_KEY: "sk-test",
      }),
    ).toBe("openai");
  });

  it("uses Groq when only Groq key is set", () => {
    expect(
      resolveLlmProviderId({
        ...base,
        GROQ_API_KEY: "gsk_test",
      }),
    ).toBe("groq");
  });
});

describe("resolveChatModelId", () => {
  it("returns gpt-4o-mini for OpenAI balanced profile", () => {
    expect(
      resolveChatModelId(
        { ...base, AI_LLM_PROVIDER: "openai", OPENAI_API_KEY: "sk-test" },
        "balanced",
      ),
    ).toBe("gpt-4o-mini");
  });

  it("maps retired Groq llama ids to gpt-oss-20b", () => {
    expect(
      resolveChatModelId(
        {
          ...base,
          AI_LLM_PROVIDER: "groq",
          GROQ_API_KEY: "gsk_test",
          GROQ_CHAT_MODEL: "llama-3.1-8b-instant",
        },
        "balanced",
      ),
    ).toBe("openai/gpt-oss-20b");
  });
});