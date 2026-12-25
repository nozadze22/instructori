# Phase 5 — Production API & Instructori integration

## Public HTTP API (`/api/v1/*`)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/v1/health` | Optional | Public API liveness |
| GET | `/api/v1/conversations` | JWT / header | List metadata (max 50) |
| POST | `/api/v1/conversations` | JWT | Create or resume session (`sessionId` optional) |
| GET | `/api/v1/conversations/:sessionId` | JWT | Metadata + message ids (not full bodies) |

Auth: `Authorization: Bearer <access_token>` or `x-instructori-access-token` (set by Next proxy from cookie).

Agent chat (streaming, tools, approvals): **WebSocket** `/agents/InstructoriChatAgent/:sessionId` — not exposed as a separate REST stream. The Instructori frontend uses `useAgent` + `useAgentChat`.

Internal only (blocked in production unless `AI_INTERNAL_API_SECRET` or `ENVIRONMENT=development`):

- `GET|POST /api/ai/test`
- `POST /api/knowledge/ingest` (+ `x-ai-knowledge-ingest-secret`)

## Frontend

- Page: `/asistenti` (`src/features/ai-assistant/`)
- HTTP proxy: `/api/ai/*` → Worker `/api/*`
- WS credentials: `GET /api/ai/v1/ws-credentials` (same-origin cookie → short-lived token for WS query)

Env:

- `AI_SERVICE_URL` — server proxy target
- `NEXT_PUBLIC_AI_SERVICE_URL` — browser WebSocket host

## Security

- CORS: `CORS_ALLOWED_ORIGINS`
- Rate limit: Upstash (`UPSTASH_REDIS_REST_*`) + `AI_RATE_LIMIT_PER_MINUTE` (fail-open if Redis missing)
- Body limit: 256 KiB
- Conversation ownership: Postgres metadata + `onConnect` / each chat turn
- Production: set `AI_GATEWAY_DEV_HEADER_AUTH=false`

## Deploy & rollback

1. `pnpm prisma:deploy` against production AI DB
2. Configure Wrangler secrets: `DATABASE_URL`, ingest secret, optional Redis, `AI_INTERNAL_API_SECRET`
3. Set real Hyperdrive ID in `wrangler.jsonc`
4. `pnpm deploy` from `AI/`
5. Set frontend `AI_SERVICE_URL` / `NEXT_PUBLIC_AI_SERVICE_URL` to the Worker URL

Rollback: redeploy previous Worker version in Cloudflare dashboard; Durable Object state is forward-compatible — avoid destructive migrations without backup.

## Rollback risks

See README production risks section.