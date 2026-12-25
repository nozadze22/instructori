import type { PrismaClient } from "../../generated/prisma/client.js";
import type { KnowledgeSourceCategory } from "../../generated/prisma/client.js";

export type VectorSearchRow = {
  chunkId: string;
  documentId: string;
  documentSlug: string;
  documentTitle: string;
  category: KnowledgeSourceCategory;
  chunkIndex: number;
  content: string;
  similarity: number;
};

export type VectorSearchFilters = {
  category?: KnowledgeSourceCategory | undefined;
  locale?: string | undefined;
  documentSlug?: string | undefined;
  minSimilarity?: number | undefined;
  limit: number;
};

export function toPgVector(values: number[]): string {
  return `[${values.map((v) => Number(v).toFixed(8)).join(",")}]`;
}

export class PgVectorStore {
  constructor(private readonly prisma: PrismaClient) {}

  async similaritySearch(
    queryVector: number[],
    filters: VectorSearchFilters,
  ): Promise<VectorSearchRow[]> {
    const minSim = filters.minSimilarity ?? 0;
    const category = filters.category ?? null;
    const locale = filters.locale ?? null;
    const documentSlug = filters.documentSlug ?? null;
    const vectorLiteral = toPgVector(queryVector);

    const rows = await this.prisma.$queryRawUnsafe<VectorSearchRow[]>(
      `
      SELECT
        c.id AS "chunkId",
        c."documentId" AS "documentId",
        d.slug AS "documentSlug",
        d.title AS "documentTitle",
        d.category::text AS category,
        c."chunkIndex" AS "chunkIndex",
        c.content AS content,
        (1 - (e.embedding <=> $1::vector))::float8 AS similarity
      FROM chunk_embeddings e
      INNER JOIN document_chunks c ON c.id = e."chunkId"
      INNER JOIN knowledge_documents d ON d.id = c."documentId"
      WHERE d.status = 'READY'
        AND e.embedding IS NOT NULL
        AND ($2::text IS NULL OR d.category::text = $2)
        AND ($3::text IS NULL OR d.locale = $3)
        AND ($4::text IS NULL OR d.slug = $4)
        AND (1 - (e.embedding <=> $1::vector)) >= $5
      ORDER BY e.embedding <=> $1::vector
      LIMIT $6
      `,
      vectorLiteral,
      category,
      locale,
      documentSlug,
      minSim,
      filters.limit,
    );

    return rows.map((row) => ({
      ...row,
      category: row.category as KnowledgeSourceCategory,
      similarity: Number(row.similarity),
    }));
  }
}