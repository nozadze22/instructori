# Phase 4 — AI Database, Memory and RAG

## Message source of truth

| Store | Responsibility |
|-------|----------------|
| **Durable Object (AIChatAgent SQLite)** | Full chat messages, streaming, resumption |
| **PostgreSQL (`ai_conversations`, `ai_message_metadata`)** | Session metadata, message ids, optional content **hash** (not full text) |

## Knowledge base

| Table | Purpose |
|-------|---------|
| `knowledge_documents` | Versioned documents by `slug` + `category` + `locale` |
| `document_chunks` | Chunk text + hashes |
| `chunk_embeddings` | `vector(384)` + `modelId` (pgvector) |

Embedding model is **independent** from the chat LLM (default `@cf/baai/bge-small-en-v1.5`, 384d). Configure via `AI_EMBEDDING_MODEL` / `AI_EMBEDDING_DIMENSIONS` (requires matching DB vector dimension + migration).

## Ingestion

```bash
curl -X POST http://127.0.0.1:8787/api/knowledge/ingest \
  -H "content-type: application/json" \
  -H "x-ai-knowledge-ingest-secret: $AI_KNOWLEDGE_INGEST_SECRET" \
  -d '{
    "slug": "faq-general",
    "title": "General FAQ",
    "category": "FAQ",
    "format": "FAQ",
    "locale": "ka-GE",
    "rawContent": "{\"items\":[{\"question\":\"What is Instructori?\",\"answer\":\"A platform for instructors and learners.\"}]}"
  }'
```

Supported formats: `TEXT`, `MARKDOWN`, `JSON`, `FAQ`.

## RAG at chat time

1. Latest **user** message text is embedded.
2. `RetrievalService` runs pgvector cosine search (`minSimilarity`, `topK`, filters).
3. Bounded context is appended to the **system** prompt with `[source:slug#chunk]` markers.
4. Tool `knowledge.search` exposes the same retrieval for explicit agent lookups.

## Tool

- **`knowledge.search`** — permission `knowledge:read`, structured hits + sources.

## Analytics tables

- `ai_tool_executions` — reserved for Phase 5+ tool audit hooks.
- `ai_agent_usage` — model id + latency per chat turn (metadata only).

## Migrate

```bash
pnpm exec prisma migrate deploy
```

## Tests

```bash
pnpm test test/knowledge
```