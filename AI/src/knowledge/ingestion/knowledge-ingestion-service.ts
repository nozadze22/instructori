import type { Prisma, PrismaClient } from "../../generated/prisma/client.js";
import type { EmbeddingService } from "../embedding/embedding-service.js";
import {
  chunkText,
  estimateTokens,
  normalizeKnowledgeText,
  sha256Hex,
} from "../utils/text.js";
import { PgVectorStore, toPgVector } from "../search/vector-store.js";
import {
  extractTextFromDocument,
  ingestDocumentInputSchema,
  type IngestDocumentInput,
} from "./document-validation.js";

export type IngestDocumentResult = {
  documentId: string;
  slug: string;
  version: number;
  chunkCount: number;
  embeddedCount: number;
  reusedEmbeddings: number;
};

export class KnowledgeIngestionService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly embeddings: EmbeddingService,
    private readonly _vectors: PgVectorStore,
  ) {}

  async ingest(input: IngestDocumentInput): Promise<IngestDocumentResult> {
    const parsed = ingestDocumentInputSchema.parse(input);
    const extracted = normalizeKnowledgeText(
      extractTextFromDocument(parsed.format, parsed.rawContent),
    );
    const contentHash = await sha256Hex(extracted);
    const chunks = chunkText(extracted);

    const latest = await this.prisma.knowledgeDocument.findFirst({
      where: { slug: parsed.slug },
      orderBy: { version: "desc" },
      select: { version: true, contentHash: true, id: true },
    });

    if (latest?.contentHash === contentHash) {
      return {
        documentId: latest.id,
        slug: parsed.slug,
        version: latest.version,
        chunkCount: chunks.length,
        embeddedCount: 0,
        reusedEmbeddings: chunks.length,
      };
    }

    const version = parsed.version ?? (latest?.version ?? 0) + 1;

    const document = await this.prisma.$transaction(async (tx) => {
      const doc = await tx.knowledgeDocument.create({
        data: {
          slug: parsed.slug,
          version,
          title: parsed.title,
          category: parsed.category,
          format: parsed.format,
          locale: parsed.locale,
          status: "PROCESSING",
          contentHash,
          sourceUri: parsed.sourceUri ?? null,
          ...(parsed.metadata !== undefined
            ? { metadata: parsed.metadata as Prisma.InputJsonValue }
            : {}),
        },
      });

      const chunkRecords = await Promise.all(
        chunks.map(async (content, chunkIndex) => {
          const chunkContentHash = await sha256Hex(content);
          return tx.documentChunk.create({
            data: {
              documentId: doc.id,
              chunkIndex,
              content,
              contentHash: chunkContentHash,
              tokenEstimate: estimateTokens(content),
              metadata: { slug: parsed.slug },
            },
          });
        }),
      );

      return { doc, chunkRecords };
    });

    let embeddedCount = 0;
    let reusedEmbeddings = 0;

    const texts = document.chunkRecords.map((c) => c.content);
    const vectors = await this.embeddings.embedBatch(texts);

    for (let i = 0; i < document.chunkRecords.length; i++) {
      const chunk = document.chunkRecords[i]!;
      const vector = vectors[i];
      if (!vector) {
        continue;
      }

      const reused = await this.prisma.chunkEmbedding.findFirst({
        where: {
          modelId: this.embeddings.modelId,
          contentHash: chunk.contentHash,
        },
        orderBy: { createdAt: "asc" },
      });

      const embeddingRow = await this.prisma.chunkEmbedding.create({
        data: {
          chunkId: chunk.id,
          modelId: this.embeddings.modelId,
          dimensions: this.embeddings.dimensions,
          contentHash: chunk.contentHash,
        },
      });

      if (reused) {
        await this.prisma.$executeRawUnsafe(
          `
          UPDATE chunk_embeddings target
          SET embedding = source.embedding
          FROM chunk_embeddings source
          WHERE target.id = $1 AND source.id = $2
          `,
          embeddingRow.id,
          reused.id,
        );
        reusedEmbeddings++;
        continue;
      }

      await this.prisma.$executeRawUnsafe(
        `UPDATE chunk_embeddings SET embedding = $1::vector WHERE id = $2`,
        toPgVector(vector),
        embeddingRow.id,
      );
      embeddedCount++;
    }

    await this.prisma.knowledgeDocument.update({
      where: { id: document.doc.id },
      data: { status: "READY" },
    });

    return {
      documentId: document.doc.id,
      slug: parsed.slug,
      version,
      chunkCount: document.chunkRecords.length,
      embeddedCount,
      reusedEmbeddings,
    };
  }
}