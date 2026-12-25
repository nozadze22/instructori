import {
  EmbeddingError,
  type EmbeddingProvider,
} from "../../knowledge/embedding/embedding-provider.js";
import type { EmbeddingConfig } from "../../knowledge/config.js";

type WorkersEmbeddingResponse = {
  data?: number[][];
  shape?: number[];
};

export class WorkersAiEmbeddingProvider implements EmbeddingProvider {
  constructor(
    readonly config: EmbeddingConfig,
    private readonly ai: Ai,
  ) {}

  async embedTexts(texts: readonly string[]): Promise<import("../../knowledge/embedding/embedding-provider.js").EmbeddingBatchResult> {
    if (texts.length === 0) {
      return {
        vectors: [],
        modelId: this.config.modelId,
        dimensions: this.config.dimensions,
      };
    }

    try {
      const result = (await this.ai.run(
        this.config.modelId as "@cf/baai/bge-small-en-v1.5",
        {
          text: [...texts],
          pooling: this.config.pooling,
        },
      )) as WorkersEmbeddingResponse;

      const vectors = result.data ?? [];
      for (const vector of vectors) {
        if (vector.length !== this.config.dimensions) {
          throw new EmbeddingError(
            `Expected ${this.config.dimensions} dimensions, got ${vector.length}`,
          );
        }
      }

      return {
        vectors,
        modelId: this.config.modelId,
        dimensions: this.config.dimensions,
      };
    } catch (err) {
      if (err instanceof EmbeddingError) {
        throw err;
      }
      throw new EmbeddingError("Workers AI embedding request failed", {
        cause: err,
      });
    }
  }
}