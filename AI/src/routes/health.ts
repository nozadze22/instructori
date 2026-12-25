import { createPrismaClient } from "../db/prisma.js";
import type { WorkerEnv } from "../env.js";
import { resolveDatabaseUrl } from "../env.js";
import { resolveLlmProviderId } from "../runtime/llm/llm-provider.js";
import { loadGatewayConfig } from "../gateway/config.js";

export type HealthStatus = {
  status: "ok" | "degraded";
  service: string;
  environment: string;
  checks: {
    database: { ok: boolean; detail?: string };
    aiBinding: { ok: boolean };
    chatLlm: { ok: boolean; provider: string };
    chatAgent: { ok: boolean };
    instructoriApi: { ok: boolean; detail?: string };
  };
  timestamp: string;
};

export async function handleHealth(
  env: WorkerEnv,
  ctx: ExecutionContext,
): Promise<Response> {
  const environment = env.ENVIRONMENT ?? "unknown";
  const llmProvider = resolveLlmProviderId(env);
  const chatLlmOk =
    llmProvider === "openai"
      ? Boolean(env.OPENAI_API_KEY?.trim())
      : llmProvider === "groq"
        ? Boolean(env.GROQ_API_KEY?.trim())
        : Boolean(env.AI);

  const checks: HealthStatus["checks"] = {
    database: { ok: false },
    aiBinding: { ok: Boolean(env.AI) },
    chatLlm: { ok: chatLlmOk, provider: llmProvider },
    chatAgent: { ok: Boolean(env.INSTRUCTORI_CHAT_AGENT) },
    instructoriApi: { ok: false },
  };

  try {
    const base = loadGatewayConfig(env).instructoriApiBaseUrl.replace(/\/$/, "");
    const probe = await fetch(
      `${base}/public/instructors/catalog-preview?sort=rating&limit=1`,
      { signal: AbortSignal.timeout(5_000) },
    );
    checks.instructoriApi = {
      ok: probe.ok,
      detail: `${base} → ${probe.status}`,
    };
  } catch (err) {
    checks.instructoriApi = {
      ok: false,
      detail: err instanceof Error ? err.message : "fetch failed",
    };
  }

  if (!resolveDatabaseUrl(env)) {
    checks.database = {
      ok: false,
      detail: "No HYPERDRIVE or DATABASE_URL configured",
    };
  } else {
    try {
      const { client, disconnect } = createPrismaClient(env);
      const meta = await client.aiServiceMeta.findFirst({
        select: { key: true, value: true },
      });
      ctx.waitUntil(disconnect());
      checks.database = {
        ok: true,
        detail: meta ? `meta:${meta.key}=${meta.value}` : "connected",
      };
    } catch (err) {
      checks.database = {
        ok: false,
        detail: err instanceof Error ? err.message : "database error",
      };
    }
  }

  const ok =
    checks.database.ok && checks.chatLlm.ok && checks.chatAgent.ok;
  const body: HealthStatus = {
    status: ok ? "ok" : "degraded",
    service: "instructori-ai",
    environment,
    checks,
    timestamp: new Date().toISOString(),
  };

  return Response.json(body, { status: ok ? 200 : 503 });
}