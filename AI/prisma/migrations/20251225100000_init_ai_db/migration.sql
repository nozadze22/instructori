-- Separate AI PostgreSQL database (pgvector ready for Phase 2+).

CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE "ai_service_meta" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_service_meta_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ai_service_meta_key_key" ON "ai_service_meta"("key");

INSERT INTO "ai_service_meta" ("id", "key", "value", "updatedAt")
VALUES ('init', 'schema_version', '1', CURRENT_TIMESTAMP)
ON CONFLICT ("key") DO NOTHING;