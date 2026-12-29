import { createPrismaClient } from "../db/prisma.js";
import type { WorkerEnv } from "../env.js";
import {
  DEFAULT_RAG_CONFIG,
  loadEmbeddingConfig,
  type RagConfig,
} from "./config.js";
import { EmbeddingService } from "./embedding/embedding-service.js";
import { KnowledgeIngestionService } from "./ingestion/knowledge-ingestion-service.js";
import { ConversationMetadataService } from "./persistence/conversation-metadata-service.js";
import { RetrievalService } from "./retrieval/retrieval-service.js";
import { PgVectorStore } from "./search/vector-store.js";
import { WorkersAiEmbeddingProvider } from "../runtime/cloudflare/workers-ai-embedding.js";
import type { KnowledgeRetrievalService } from "../core/interfaces/knowledge-retrieval.js";
import type { PrismaClient } from "../generated/prisma/client.js";

export type KnowledgeServices = {
  prisma: PrismaClient;
  retrieval: KnowledgeRetrievalService;
  ingestion: KnowledgeIngestionService;
  conversations: ConversationMetadataService;
  disconnect: () => Promise<void>;
};

export function createKnowledgeServices(
  env: WorkerEnv,
  ragConfig: RagConfig = DEFAULT_RAG_CONFIG,
): KnowledgeServices {
  const { client, disconnect } = createPrismaClient(env);
  const embeddingConfig = loadEmbeddingConfig(env);
  const provider = new WorkersAiEmbeddingProvider(embeddingConfig, env.AI);
  const embeddings = new EmbeddingService(provider);
  const vectors = new PgVectorStore(client);

  return {
    prisma: client,
    retrieval: new RetrievalService(embeddings, vectors, ragConfig),
    ingestion: new KnowledgeIngestionService(client, embeddings, vectors),
    conversations: new ConversationMetadataService(client),
    disconnect,
  };
}