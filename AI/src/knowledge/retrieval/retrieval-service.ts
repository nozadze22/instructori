import type {
  KnowledgeRetrievalService,
  KnowledgeSearchInput,
  KnowledgeSearchResult,
  RagContextBlock,
} from "../../core/interfaces/knowledge-retrieval.js";
import type { EmbeddingService } from "../embedding/embedding-service.js";
import { PgVectorStore } from "../search/vector-store.js";
import type { RagConfig } from "../config.js";

/** DB documents use `ka-GE`; models often send `ka` or `ka-ge`. */
function normalizeKnowledgeLocale(locale: string | undefined): string | undefined {
  if (!locale?.trim()) {
    return undefined;
  }
  const normalized = locale.trim().toLowerCase();
  if (normalized === "ka" || normalized.startsWith("ka-")) {
    return "ka-GE";
  }
  return locale.trim();
}

function buildSources(
  hits: KnowledgeSearchResult["hits"],
): KnowledgeSearchResult["sources"] {
  const map = new Map<
    string,
    { documentSlug: string; documentTitle: string; chunkIndexes: number[] }
  >();
  for (const hit of hits) {
    const existing = map.get(hit.documentSlug);
    if (existing) {
      existing.chunkIndexes.push(hit.chunkIndex);
    } else {
      map.set(hit.documentSlug, {
        documentSlug: hit.documentSlug,
        documentTitle: hit.documentTitle,
        chunkIndexes: [hit.chunkIndex],
      });
    }
  }
  return [...map.values()];
}

export class RetrievalService implements KnowledgeRetrievalService {
  constructor(
    private readonly embeddings: EmbeddingService,
    private readonly vectors: PgVectorStore,
    private readonly config: RagConfig,
  ) {}

  async search(input: KnowledgeSearchInput): Promise<KnowledgeSearchResult> {
    const query = input.query.trim();
    if (query.length < 2) {
      return { query, hits: [], sources: [] };
    }

    const queryVector = await this.embeddings.embedQuery(query);
    const limit = input.topK ?? this.config.defaultTopK;

    const locale = normalizeKnowledgeLocale(input.locale);

    let rows = await this.vectors.similaritySearch(queryVector, {
      limit,
      category: input.category,
      locale,
      documentSlug: input.documentSlug,
      minSimilarity: this.config.minSimilarity,
    });

    if (rows.length === 0 && input.category) {
      rows = await this.vectors.similaritySearch(queryVector, {
        limit,
        category: undefined,
        locale,
        documentSlug: input.documentSlug,
        minSimilarity: this.config.minSimilarity,
      });
    }

    const hits = rows.map((row) => ({
      chunkId: row.chunkId,
      documentId: row.documentId,
      documentSlug: row.documentSlug,
      documentTitle: row.documentTitle,
      category: row.category,
      chunkIndex: row.chunkIndex,
      content: row.content,
      similarity: row.similarity,
    }));

    return {
      query,
      hits,
      sources: buildSources(hits),
    };
  }

  async buildRagContext(input: KnowledgeSearchInput): Promise<RagContextBlock> {
    const result = await this.search(input);
    if (result.hits.length === 0) {
      return {
        contextText: "",
        sources: [],
        hitCount: 0,
      };
    }

    const lines: string[] = [
      "Retrieved knowledge (cite sources; do not invent facts beyond this list):",
    ];
    let used = 0;

    for (const hit of result.hits) {
      const block = `[source:${hit.documentSlug}#${hit.chunkIndex}] ${hit.content}`;
      if (used + block.length > this.config.maxContextChars) {
        break;
      }
      lines.push(block);
      used += block.length + 1;
    }

    return {
      contextText: lines.join("\n"),
      sources: result.sources,
      hitCount: result.hits.length,
    };
  }
}