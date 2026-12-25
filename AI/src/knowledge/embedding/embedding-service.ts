import type { EmbeddingProvider } from "./embedding-provider.js";

export class EmbeddingService {
  constructor(private readonly provider: EmbeddingProvider) {}

  get modelId(): string {
    return this.provider.config.modelId;
  }

  get dimensions(): number {
    return this.provider.config.dimensions;
  }

  async embedQuery(text: string): Promise<number[]> {
    const { vectors } = await this.provider.embedTexts([text]);
    const vector = vectors[0];
    if (!vector) {
      throw new Error("Empty embedding vector for query");
    }
    return vector;
  }

  async embedBatch(texts: readonly string[]): Promise<number[][]> {
    const batchSize = this.provider.config.batchSize;
    const all: number[][] = [];
    for (let i = 0; i < texts.length; i += batchSize) {
      const slice = texts.slice(i, i + batchSize);
      const { vectors } = await this.provider.embedTexts(slice);
      all.push(...vectors);
    }
    return all;
  }
}