import { z } from "zod";

export const embeddingConfigSchema = z.object({
  modelId: z.string().min(1),
  dimensions: z.number().int().min(64).max(4096),
  pooling: z.enum(["mean", "cls"]).default("cls"),
  batchSize: z.number().int().min(1).max(32).default(8),
});

export type EmbeddingConfig = z.infer<typeof embeddingConfigSchema>;

/** Default: small model (384d). Swap via env without changing chat model. */
export const DEFAULT_EMBEDDING_CONFIG: EmbeddingConfig = {
  modelId: "@cf/baai/bge-small-en-v1.5",
  dimensions: 384,
  pooling: "cls",
  batchSize: 8,
};

export function loadEmbeddingConfig(env: {
  AI_EMBEDDING_MODEL?: string;
  AI_EMBEDDING_DIMENSIONS?: string;
}): EmbeddingConfig {
  const modelId =
    env.AI_EMBEDDING_MODEL?.trim() || DEFAULT_EMBEDDING_CONFIG.modelId;
  const dimensions = Number(
    env.AI_EMBEDDING_DIMENSIONS ?? DEFAULT_EMBEDDING_CONFIG.dimensions,
  );
  return embeddingConfigSchema.parse({
    ...DEFAULT_EMBEDDING_CONFIG,
    modelId,
    dimensions,
  });
}

export const ragConfigSchema = z.object({
  defaultTopK: z.number().int().min(1).max(20).default(5),
  maxContextChars: z.number().int().min(500).max(12_000).default(4_000),
  minSimilarity: z.number().min(0).max(1).default(0.35),
});

export type RagConfig = z.infer<typeof ragConfigSchema>;

export const DEFAULT_RAG_CONFIG: RagConfig = ragConfigSchema.parse({});