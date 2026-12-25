import type { EmbeddingConfig } from "../config.js";

export type EmbeddingBatchResult = {
  vectors: number[][];
  modelId: string;
  dimensions: number;
};

export class EmbeddingError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, { cause: options?.cause });
    this.name = "EmbeddingError";
  }
}

export interface EmbeddingProvider {
  readonly config: EmbeddingConfig;
  embedTexts(texts: readonly string[]): Promise<EmbeddingBatchResult>;
}