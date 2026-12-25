# Phase 3 — Application Gateway

## Layout

```
src/gateway/
  client/instructori-api-client.ts   # HTTP + timeout + safe GET retries
  instructori-gateway.ts             # Business operations → API routes
  auth/authentication-service.ts     # JWT via GET /auth/me
  auth/authorization-service.ts      # Permission derivation + checks
  context/trusted-context-resolver.ts
  validation/request-validation.ts
  errors/                            # GatewayError + LLM-safe mapping
  create-request-gateway.ts          # Per chat-turn bundle
```

## Flow (each chat message)

1. `PlatformChatAgent` builds `Request` from chat headers (`chat-options.ts`).
2. `createRequestGateway()` authenticates (JWT) and resolves trusted `AgentExecutionContext`.
3. `ToolFactory` creates tools bound to `deps.instructori` (no global clients).
4. Tool `execute` calls gateway → HTTP only.

## Environment

| Variable | Purpose |
|----------|---------|
| `INSTRUCTORI_API_BASE_URL` | Nest backend (default `http://127.0.0.1:4001`) |
| `LICENSE_API_BASE_URL` | License service (default `http://127.0.0.1:4005`) |
| `AI_GATEWAY_TIMEOUT_MS` | Request timeout (default 8000) |
| `AI_GATEWAY_MAX_RETRIES` | Safe GET retries (default 2) |
| `AI_GATEWAY_DEV_HEADER_AUTH` | `true` for local header auth without JWT |

## Tools

See `src/tools/instructori/register-instructori-tools.ts`.  
Booking tools use approval + return structured errors until backend contracts exist ([PHASE3-GAPS.md](./PHASE3-GAPS.md)).