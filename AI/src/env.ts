/** Worker bindings + AI gateway configuration (see `wrangler.jsonc` / `.dev.vars`). */
export type WorkerEnv = Env & {
  INSTRUCTORI_API_BASE_URL?: string;
  LICENSE_API_BASE_URL?: string;
  THEORY_API_BASE_URL?: string;
  THEORY_ASSISTANT_SECRET?: string;
  AI_GATEWAY_TIMEOUT_MS?: string;
  AI_GATEWAY_MAX_RETRIES?: string;
  AI_GATEWAY_DEV_HEADER_AUTH?: string;
  AI_EMBEDDING_MODEL?: string;
  AI_EMBEDDING_DIMENSIONS?: string;
  AI_KNOWLEDGE_INGEST_SECRET?: string;
  AI_INTERNAL_API_SECRET?: string;
  CORS_ALLOWED_ORIGINS?: string;
  UPSTASH_REDIS_REST_URL?: string;
  UPSTASH_REDIS_REST_TOKEN?: string;
  AI_RATE_LIMIT_PER_MINUTE?: string;
  AI_TOOL_LOG?: string;
  AI_INSTRUCTORI_PROXY_VIA_NEXT?: string;
  /** Chat LLM vendor: `openai` (default when key set), `groq`, or `workers-ai`. */
  AI_LLM_PROVIDER?: string;
  OPENAI_API_KEY?: string;
  /** Overrides profile model; default cheap chat model is `gpt-4o-mini`. */
  OPENAI_CHAT_MODEL?: string;
  GROQ_API_KEY?: string;
  GROQ_CHAT_MODEL?: string;
  /** Optional cap for assistant reply length (default 1024). */
  AI_CHAT_MAX_OUTPUT_TOKENS?: string;
};

/** Resolve Postgres URL: Hyperdrive in production, direct URL for local CLI/tests. */
export function resolveDatabaseUrl(env: WorkerEnv): string | undefined {
  const direct = env.DATABASE_URL?.trim();
  const envName = env.ENVIRONMENT?.trim().toLowerCase();
  const preferDirect =
    envName === "development" ||
    envName === "local" ||
    envName === "test";

  // Local wrangler always binds Hyperdrive to docker :5433; prefer Neon from .dev.vars.
  if (preferDirect && direct) {
    return direct;
  }

  const hyperdrive = env.HYPERDRIVE?.connectionString?.trim();
  if (hyperdrive) {
    return hyperdrive;
  }
  return direct || undefined;
}