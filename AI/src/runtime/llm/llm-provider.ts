import { createGroq } from "@ai-sdk/groq";
import { createOpenAI } from "@ai-sdk/openai";
import { createAI } from "agents/models/ai-sdk";
import type { LanguageModelProvider } from "../../core/interfaces/language-model.js";
import type { ModelProfileId } from "../../core/types/model-profile.js";
import { getPlatformRegistries } from "../../core/platform.js";
import { ensurePlatformBootstrapped } from "../../platform/bootstrap.js";
import type { WorkerEnv } from "../../env.js";

export type LlmProviderId = "openai" | "groq" | "workers-ai";

/** Groq shut these down for free/dev tiers on 2026-08-16. */
const RETIRED_GROQ_MODELS: Record<string, string> = {
  "llama-3.1-8b-instant": "openai/gpt-oss-20b",
  "llama-3.3-70b-versatile": "openai/gpt-oss-20b",
};

/** Which vendor supplies the chat LLM (embeddings may still use Workers AI). */
export function resolveLlmProviderId(env: WorkerEnv): LlmProviderId {
  const explicit = env.AI_LLM_PROVIDER?.trim().toLowerCase();
  if (
    explicit === "openai" ||
    explicit === "groq" ||
    explicit === "workers-ai"
  ) {
    return explicit;
  }
  if (env.OPENAI_API_KEY?.trim()) {
    return "openai";
  }
  if (env.GROQ_API_KEY?.trim()) {
    return "groq";
  }
  return "workers-ai";
}

export function resolveChatModelId(
  env: WorkerEnv,
  profileId: ModelProfileId,
): string {
  ensurePlatformBootstrapped();
  const profile = getPlatformRegistries().models.get(profileId);
  const provider = resolveLlmProviderId(env);
  if (provider === "openai") {
    return (
      env.OPENAI_CHAT_MODEL?.trim() || profile.openaiModelId || "gpt-4o-mini"
    );
  }
  if (provider === "groq") {
    const requested = env.GROQ_CHAT_MODEL?.trim() || profile.groqModelId;
    return RETIRED_GROQ_MODELS[requested] ?? requested;
  }
  return profile.workersAiModelId;
}

export function createLanguageModelProvider(
  env: WorkerEnv,
): LanguageModelProvider {
  const provider = resolveLlmProviderId(env);

  if (provider === "openai") {
    const apiKey = env.OPENAI_API_KEY?.trim();
    if (!apiKey) {
      throw new Error(
        "OPENAI_API_KEY is required. Add it to AI/.dev.vars or set AI_LLM_PROVIDER=groq for free-tier Groq.",
      );
    }
    const openai = createOpenAI({ apiKey });
    return {
      languageModel(modelId: string) {
        return openai(modelId);
      },
    };
  }

  if (provider === "groq") {
    const apiKey = env.GROQ_API_KEY?.trim();
    if (!apiKey) {
      throw new Error(
        "GROQ_API_KEY is required when AI_LLM_PROVIDER=groq. Get a free key at https://console.groq.com",
      );
    }
    const groq = createGroq({ apiKey });
    return {
      languageModel(modelId: string) {
        return groq(modelId);
      },
    };
  }

  const binding = env.AI;
  if (!binding) {
    throw new Error(
      "Workers AI binding missing. Set OPENAI_API_KEY or GROQ_API_KEY for an external chat LLM.",
    );
  }
  const workersAi = createAI({ binding });
  return {
    languageModel(workersAiModelId: string) {
      return workersAi(
        workersAiModelId as "@cf/meta/llama-3.1-8b-instruct-fp8-fast",
      );
    },
  };
}