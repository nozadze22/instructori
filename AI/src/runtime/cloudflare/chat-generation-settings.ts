import type { WorkerEnv } from "../../env.js";

export function resolveChatGenerationSettings(env: WorkerEnv): {
  maxOutputTokens: number;
  frequencyPenalty: number;
  presencePenalty: number;
} {
  const maxFromEnv = Number(env.AI_CHAT_MAX_OUTPUT_TOKENS);
  return {
    maxOutputTokens:
      Number.isFinite(maxFromEnv) && maxFromEnv > 0
        ? Math.min(maxFromEnv, 4096)
        : 1024,
    frequencyPenalty: 0.45,
    presencePenalty: 0.15,
  };
}