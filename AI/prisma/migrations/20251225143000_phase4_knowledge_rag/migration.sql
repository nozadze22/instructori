-- Phase 4: conversations metadata, knowledge base, pgvector embeddings

CREATE TYPE "KnowledgeSourceCategory" AS ENUM (
  'PLATFORM',
  'DRIVING_EXAM',
  'FAQ',
  'RULES',
  'INSTRUCTOR_DOCS',
  'HELP'
);

CREATE TYPE "KnowledgeDocumentStatus" AS ENUM (
  'DRAFT',
  'PROCESSING',
  'READY',
  'FAILED',
  'ARCHIVED'
);

CREATE TYPE "KnowledgeFormat" AS ENUM ('TEXT', 'MARKDOWN', 'JSON', 'FAQ');

CREATE TABLE "ai_conversations" (
    "id" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "locale" TEXT,
    "durableObjectId" TEXT,
    "lastMessageAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_conversations_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ai_conversations_sessionId_agentId_key" ON "ai_conversations"("sessionId", "agentId");
CREATE INDEX "ai_conversations_userId_agentId_idx" ON "ai_conversations"("userId", "agentId");

CREATE TABLE "ai_message_metadata" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "externalMessageId" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "contentHash" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_message_metadata_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ai_message_metadata_conversationId_externalMessageId_key"
  ON "ai_message_metadata"("conversationId", "externalMessageId");
CREATE INDEX "ai_message_metadata_conversationId_idx" ON "ai_message_metadata"("conversationId");

CREATE TABLE "knowledge_documents" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "category" "KnowledgeSourceCategory" NOT NULL,
    "format" "KnowledgeFormat" NOT NULL,
    "status" "KnowledgeDocumentStatus" NOT NULL DEFAULT 'DRAFT',
    "locale" TEXT NOT NULL DEFAULT 'ka-GE',
    "metadata" JSONB,
    "contentHash" TEXT NOT NULL,
    "sourceUri" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "knowledge_documents_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "knowledge_documents_slug_version_key" ON "knowledge_documents"("slug", "version");
CREATE INDEX "knowledge_documents_category_locale_status_idx"
  ON "knowledge_documents"("category", "locale", "status");

CREATE TABLE "document_chunks" (
    "id" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "chunkIndex" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "contentHash" TEXT NOT NULL,
    "tokenEstimate" INTEGER,
    "metadata" JSONB,

    CONSTRAINT "document_chunks_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "document_chunks_documentId_chunkIndex_key" ON "document_chunks"("documentId", "chunkIndex");
CREATE INDEX "document_chunks_contentHash_idx" ON "document_chunks"("contentHash");

CREATE TABLE "chunk_embeddings" (
    "id" TEXT NOT NULL,
    "chunkId" TEXT NOT NULL,
    "modelId" TEXT NOT NULL,
    "dimensions" INTEGER NOT NULL,
    "contentHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "embedding" vector(384),

    CONSTRAINT "chunk_embeddings_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "chunk_embeddings_chunkId_key" ON "chunk_embeddings"("chunkId");
CREATE INDEX "chunk_embeddings_modelId_contentHash_idx" ON "chunk_embeddings"("modelId", "contentHash");

CREATE INDEX "chunk_embeddings_embedding_hnsw_idx"
  ON "chunk_embeddings" USING hnsw ("embedding" vector_cosine_ops);

CREATE TABLE "ai_tool_executions" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT,
    "requestId" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "toolId" TEXT NOT NULL,
    "effect" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "durationMs" INTEGER,
    "errorCode" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_tool_executions_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ai_tool_executions_requestId_idx" ON "ai_tool_executions"("requestId");
CREATE INDEX "ai_tool_executions_userId_toolId_idx" ON "ai_tool_executions"("userId", "toolId");

CREATE TABLE "ai_agent_usage" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT,
    "requestId" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "modelId" TEXT NOT NULL,
    "inputTokens" INTEGER,
    "outputTokens" INTEGER,
    "latencyMs" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_agent_usage_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ai_agent_usage_agentId_createdAt_idx" ON "ai_agent_usage"("agentId", "createdAt");

ALTER TABLE "ai_message_metadata"
  ADD CONSTRAINT "ai_message_metadata_conversationId_fkey"
  FOREIGN KEY ("conversationId") REFERENCES "ai_conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "document_chunks"
  ADD CONSTRAINT "document_chunks_documentId_fkey"
  FOREIGN KEY ("documentId") REFERENCES "knowledge_documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "chunk_embeddings"
  ADD CONSTRAINT "chunk_embeddings_chunkId_fkey"
  FOREIGN KEY ("chunkId") REFERENCES "document_chunks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ai_tool_executions"
  ADD CONSTRAINT "ai_tool_executions_conversationId_fkey"
  FOREIGN KEY ("conversationId") REFERENCES "ai_conversations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "ai_agent_usage"
  ADD CONSTRAINT "ai_agent_usage_conversationId_fkey"
  FOREIGN KEY ("conversationId") REFERENCES "ai_conversations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

UPDATE "ai_service_meta"
SET "value" = '2', "updatedAt" = CURRENT_TIMESTAMP
WHERE "key" = 'schema_version';