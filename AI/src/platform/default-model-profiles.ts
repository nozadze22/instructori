import type { ModelProfile } from "../core/types/model-profile.js";

/** Central model catalog — agents reference profile ids only. */
export const defaultModelProfiles: ModelProfile[] = [
  {
    id: "fast",
    description: "Low-latency replies for chat and lightweight tasks",
    workersAiModelId: "@cf/meta/llama-3.1-8b-instruct-fp8-fast",
    openaiModelId: "gpt-4o-mini",
    groqModelId: "openai/gpt-oss-20b",
  },
  {
    id: "balanced",
    description: "Default quality/latency balance",
    workersAiModelId: "@cf/zai-org/glm-4.7-flash",
    openaiModelId: "gpt-4o-mini",
    groqModelId: "openai/gpt-oss-20b",
  },
  {
    id: "multilingual",
    description: "Stronger multilingual assistant behavior",
    workersAiModelId: "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
    openaiModelId: "gpt-4o-mini",
    groqModelId: "openai/gpt-oss-20b",
  },
];

export function getDefaultFastModelId(): string {
  return defaultModelProfiles.find((p) => p.id === "fast")!.workersAiModelId;
}