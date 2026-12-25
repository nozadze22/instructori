# Instructori AI Microservice

Phase 1: Workers foundation. Phase 2: [agent core](./docs/PHASE2-AGENT-CORE.md). Phase 3: [Gateway](./docs/PHASE3-GATEWAY.md). Phase 4: [RAG & knowledge](./docs/PHASE4-RAG.md). Phase 5: [Production & frontend](./docs/PHASE5-PRODUCTION.md).

Independent Cloudflare Workers service for Instructori AI features. This package does **not** share a database or Prisma schema with `backend/`.

## Stack

- TypeScript (strict), Wrangler, Cloudflare Workers
- Cloudflare Agents SDK + `AIChatAgent` (`@cloudflare/ai-chat`)
- Vercel AI SDK v7 + `createAI` from `agents/models/ai-sdk`
- PostgreSQL + Prisma ORM (`@prisma/adapter-pg`) + pgvector (extension enabled in migrations)
- Hyperdrive binding for production Postgres from Workers
- Vitest for unit tests

## Prerequisites

- Node.js 20+
- Cloudflare account (Workers AI on the free tier is enough for `/api/ai/test`)
- Docker (optional, for local Postgres via `docker-compose.yml`)

## Quick start

```bash
cd AI
cp .env.example .env
cp .dev.vars.example .dev.vars

# Start dedicated AI Postgres (port 5433)
docker compose up -d

pnpm install

pnpm exec prisma migrate deploy   # applies pgvector + ai_service_meta
pnpm run cf-typegen
pnpm dev
```

### Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Service + DB + AI binding checks |
| GET/POST | `/api/ai/test` | Internal LLM smoke test (dev / `x-ai-internal-secret` only in prod) |
| GET/POST | `/api/v1/conversations` | Authenticated conversation metadata API |
| GET | `/api/v1/conversations/:sessionId` | Conversation metadata + message ids |
| POST | `/api/knowledge/ingest` | Internal knowledge ingestion (`x-ai-knowledge-ingest-secret`) |
| * | `/agents/InstructoriChatAgent/:sessionId` | WebSocket chat (streaming, tools, approvals) |

Example:

```bash
curl http://localhost:8787/health
curl http://localhost:8787/api/ai/test
curl -X POST http://localhost:8787/api/ai/test -H "content-type: application/json" -d "{\"prompt\":\"Say hi in Georgian.\"}"
```

## Environment

| Variable | Where | Purpose |
|----------|--------|---------|
| `DATABASE_URL` | `.env`, `.dev.vars` | Prisma CLI + Worker fallback when Hyperdrive is not used |
| `DIRECT_DATABASE_URL` | `.env` (optional) | Direct connection for migrations through a pooler |
| `HYPERDRIVE` | `wrangler.jsonc` | Production / pooled Postgres (`env.HYPERDRIVE.connectionString`) |
| `AI` | `wrangler.jsonc` | Workers AI binding (no API key in code) |
| `INSTRUCTORI_API_BASE_URL` | vars | Instructori Nest API for gateway tools |
| `CORS_ALLOWED_ORIGINS` | vars | Comma-separated browser origins |
| `UPSTASH_REDIS_REST_URL/TOKEN` | secrets | Optional rate limiting |
| `AI_RATE_LIMIT_PER_MINUTE` | vars | Per-IP request budget (default 120) |
| `AI_INTERNAL_API_SECRET` | secret | Protects `/api/ai/test` in production |
| `AI_GATEWAY_DEV_HEADER_AUTH` | vars | **Must be `false` in production** |

Update `wrangler.jsonc`:

1. Set `hyperdrive[0].id` to your real Hyperdrive configuration ID before deploy.
2. Adjust `localConnectionString` to match your local DB if needed.

Never commit `.env` or `.dev.vars`.

## Scripts

| Script | Description |
|--------|-------------|
| `pnpm dev` | `wrangler dev` |
| `pnpm deploy` | Deploy Worker + Durable Objects |
| `pnpm build` | `tsc --noEmit` |
| `pnpm test` | Vitest |
| `pnpm prisma:migrate` | Create/apply dev migrations |
| `pnpm prisma:generate` | Regenerate Prisma client |
| `pnpm cf-typegen` | Regenerate `worker-configuration.d.ts` |

## Architecture notes

- **Separate DB**: Only `instructori_ai` (or your hosted equivalent). Do not point at the main Instructori backend database.
- **Prisma in Workers**: A new `PrismaClient` is created per request with `maxUses: 1` on `PrismaPg`.
- **Chat state**: Conversation messages live in the Durable Object SQLite store (`InstructoriChatAgent`), not in Postgres (Phase 1).
- **pgvector**: Knowledge embeddings in Postgres (`vector(384)`); chat bodies stay in the DO.
- **Public vs internal**: Frontend uses `/api/v1/*` + agent WebSocket; gateway and ingest are not public.

## Security model

- User identity from Instructori JWT (`/auth/me`); never trust model-supplied user ids.
- Conversation rows in Postgres enforce ownership; `onConnect` rejects cross-tenant WebSocket joins.
- Tool permissions derived from gateway; booking writes require explicit UI approval.
- Structured logs redact tokens/secrets; request id header `x-request-id`.

## Frontend integration

Instructori Next.js app:

- Route `/asistenti` — `useAgent` + `useAgentChat`
- Proxy `/api/ai/*` → this Worker (sets `x-instructori-access-token` from cookie)
- Env: `AI_SERVICE_URL`, `NEXT_PUBLIC_AI_SERVICE_URL` (see `frontend/.env.example`)

## Troubleshooting

| Symptom | Check |
|---------|--------|
| 401 on chat | Access token cookie; proxy header; `AI_GATEWAY_DEV_HEADER_AUTH` only in dev |
| WS close 4401 | Session owned by another user; create new conversation |
| 429 | Redis rate limit or lower `AI_RATE_LIMIT_PER_MINUTE` |
| Degraded `/health` | `DATABASE_URL` / Hyperdrive `localConnectionString` alignment |
| Booking tools fail | Backend APIs not implemented — see [PHASE3-GAPS](./docs/PHASE3-GAPS.md) |

## Deployment

```bash
pnpm build
pnpm test
pnpm prisma:deploy    # against production DATABASE_URL / direct URL
pnpm deploy
```

Ensure the Worker has the `AI` binding, Durable Object migration `v1`, and a valid Hyperdrive ID.