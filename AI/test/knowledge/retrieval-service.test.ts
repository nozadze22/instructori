import { describe, expect, it } from "vitest";
import type { EmbeddingProvider } from "../../src/knowledge/embedding/embedding-provider.js";
import { EmbeddingService } from "../../src/knowledge/embedding/embedding-service.js";
import { RetrievalService } from "../../src/knowledge/retrieval/retrieval-service.js";
import type { VectorSearchRow } from "../../src/knowledge/search/vector-store.js";
import { PgVectorStore } from "../../src/knowledge/search/vector-store.js";
import { DEFAULT_RAG_CONFIG } from "../../src/knowledge/config.js";

class StubEmbeddingProvider implements EmbeddingProvider {
  readonly config = {
    modelId: "stub",
    dimensions: 3,
    pooling: "cls" as const,
    batchSize: 8,
  };

  async embedTexts(texts: readonly string[]) {
    return {
      modelId: "stub",
      dimensions: 3,
      vectors: texts.map((t) => [
        t.length,
        t.includes("exam") ? 1 : 0,
        0.5,
      ]),
    };
  }
}

class StubVectorStore extends PgVectorStore {
  constructor(private readonly rows: VectorSearchRow[]) {
    super({} as never);
  }

  override async similaritySearch(): Promise<VectorSearchRow[]> {
    return this.rows;
  }
}

describe("RetrievalService", () => {
  it("returns sources and ranked hits", async () => {
    const embeddings = new EmbeddingService(new StubEmbeddingProvider());
    const vectors = new StubVectorStore([
      {
        chunkId: "c1",
        documentId: "d1",
        documentSlug: "faq-general",
        documentTitle: "FAQ",
        category: "FAQ",
        chunkIndex: 0,
        content: "Exam slots are listed in the app.",
        similarity: 0.91,
      },
    ]);
    const retrieval = new RetrievalService(
      embeddings,
      vectors,
      DEFAULT_RAG_CONFIG,
    );

    const result = await retrieval.search({ query: "exam slots" });
    expect(result.hits).toHaveLength(1);
    expect(result.sources[0]?.documentSlug).toBe("faq-general");
  });

  it("builds bounded RAG context with source markers", async () => {
    const embeddings = new EmbeddingService(new StubEmbeddingProvider());
    const vectors = new StubVectorStore([
      {
        chunkId: "c1",
        documentId: "d1",
        documentSlug: "rules",
        documentTitle: "Rules",
        category: "RULES",
        chunkIndex: 2,
        content: "Be respectful in chat.",
        similarity: 0.88,
      },
    ]);
    const retrieval = new RetrievalService(
      embeddings,
      vectors,
      DEFAULT_RAG_CONFIG,
    );

    const rag = await retrieval.buildRagContext({ query: "chat rules" });
    expect(rag.contextText).toContain("[source:rules#2]");
    expect(rag.hitCount).toBe(1);
  });

  it("handles missing knowledge gracefully", async () => {
    const embeddings = new EmbeddingService(new StubEmbeddingProvider());
    const vectors = new StubVectorStore([]);
    const retrieval = new RetrievalService(
      embeddings,
      vectors,
      DEFAULT_RAG_CONFIG,
    );
    const rag = await retrieval.buildRagContext({ query: "unknown topic xyz" });
    expect(rag.hitCount).toBe(0);
    expect(rag.contextText).toBe("");
  });
});