import { z } from "zod";

const gatewayConfigSchema = z.object({
  instructoriApiBaseUrl: z.string().url(),
  licenseApiBaseUrl: z.string().url(),
  theoryApiBaseUrl: z.string().url(),
  theoryAssistantSecret: z.string().min(1).optional(),
  requestTimeoutMs: z.number().int().min(1000).max(60_000),
  maxRetries: z.number().int().min(0).max(3),
  allowDevHeaderAuth: z.boolean(),
});

export type GatewayConfig = z.infer<typeof gatewayConfigSchema>;

function resolveInstructoriApiBaseUrl(env: {
  INSTRUCTORI_API_BASE_URL?: string;
  AI_INSTRUCTORI_PROXY_VIA_NEXT?: string;
  ENVIRONMENT?: string;
}): string {
  if (env.AI_INSTRUCTORI_PROXY_VIA_NEXT === "true") {
    return "http://127.0.0.1:3001/api";
  }
  if (env.ENVIRONMENT === "development" || env.ENVIRONMENT === "local") {
    return (
      env.INSTRUCTORI_API_BASE_URL?.trim() || "http://127.0.0.1:3001/api"
    );
  }
  return env.INSTRUCTORI_API_BASE_URL?.trim() || "http://127.0.0.1:4001";
}

export function loadGatewayConfig(env: {
  INSTRUCTORI_API_BASE_URL?: string;
  LICENSE_API_BASE_URL?: string;
  THEORY_API_BASE_URL?: string;
  THEORY_ASSISTANT_SECRET?: string;
  AI_GATEWAY_TIMEOUT_MS?: string;
  AI_GATEWAY_MAX_RETRIES?: string;
  AI_GATEWAY_DEV_HEADER_AUTH?: string;
  AI_INSTRUCTORI_PROXY_VIA_NEXT?: string;
  ENVIRONMENT?: string;
}): GatewayConfig {
  const theoryAssistantSecret = env.THEORY_ASSISTANT_SECRET?.trim();
  return gatewayConfigSchema.parse({
    instructoriApiBaseUrl: resolveInstructoriApiBaseUrl(env),
    licenseApiBaseUrl:
      env.LICENSE_API_BASE_URL?.trim() || "http://127.0.0.1:4005",
    theoryApiBaseUrl:
      env.THEORY_API_BASE_URL?.trim() || "http://127.0.0.1:4004",
    ...(theoryAssistantSecret ? { theoryAssistantSecret } : {}),
    requestTimeoutMs: Number(env.AI_GATEWAY_TIMEOUT_MS ?? 8_000),
    maxRetries: Number(env.AI_GATEWAY_MAX_RETRIES ?? 2),
    allowDevHeaderAuth: env.AI_GATEWAY_DEV_HEADER_AUTH === "true",
  });
}