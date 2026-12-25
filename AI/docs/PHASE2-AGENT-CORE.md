# Phase 2 — Reusable Agent Core

## Layout

| Path | Role |
|------|------|
| `src/core/` | Framework-agnostic registries, types, tool policies, context |
| `src/runtime/cloudflare/` | `PlatformChatAgent` (AIChatAgent + Workers AI) |
| `src/platform/` | Bootstrap, default model profiles, shared prompts |
| `src/agents/definitions/` | Declarative `AgentDefinition` objects |
| `src/tools/` | `PlatformToolDefinition` + AI SDK `tool()` factories |

The core has **no** Prisma, NestJS, or Cloudflare imports except via `src/runtime`.

## Adding a new agent (no new runtime class required)

1. **Define** `AgentDefinition` in `src/agents/definitions/<id>.ts`.
2. **Register** it in `src/platform/bootstrap.ts` (or a dedicated registrar).
3. **Expose** a Durable Object class extending `PlatformChatAgent` that returns the agent id from `getPlatformAgentId()`, *or* reuse `InstructoriChatAgent` pattern with a new DO export in Wrangler.

Example fields:

- `modelProfile`: `"fast" | "balanced" | "multilingual"` (resolved via `ModelRegistry`)
- `allowedTools`: tool ids from `ToolRegistry`
- `execution.promptId` + `promptVersion` optional (else `instructions`)
- `maxSteps`, `temperature`

## Adding a tool

1. Create `PlatformToolDefinition` with Zod `inputSchema` / `outputSchema`.
2. Implement `create(deps)` returning AI SDK `tool({ execute })`.
3. Use `deps.execution` for trusted identity — **never** trust model arguments for `userId` / permissions.
4. Register in `src/tools/register-platform-tools.ts`.

## Trusted execution context

Gateway must send headers (see `TRUSTED_CONTEXT_HEADERS` in `resolve-trusted-context.ts`):

- `x-instructori-user-id`
- `x-instructori-session-id`
- `x-instructori-locale`
- `x-instructori-role`
- `x-instructori-permissions` (comma-separated)
- optional tenant / org / request ids

Local `wrangler dev` uses safe defaults (`guest`, `ai:chat`, `ai:tools:read`) when headers are absent.

## Model profiles

| Profile | Purpose |
|---------|---------|
| `fast` | Low latency |
| `balanced` | Default chat (`instructori-assistant`) |
| `multilingual` | Heavier multilingual model |

Edit catalog in `src/platform/default-model-profiles.ts` only — not inside agent definitions.

## Example agent

`instructori-assistant` — general Q&A + `platform.server_time` read tool.

## Tests

```bash
pnpm test
```

Covers registries, prompt resolution, trusted context, tool permission policies, and bootstrap wiring.