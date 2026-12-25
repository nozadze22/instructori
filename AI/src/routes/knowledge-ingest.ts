import { z } from "zod";
import type { WorkerEnv } from "../env.js";
import { ingestDocumentInputSchema } from "../knowledge/ingestion/document-validation.js";
import { createKnowledgeServices } from "../knowledge/create-knowledge-services.js";

const ingestBodySchema = ingestDocumentInputSchema;

export async function handleKnowledgeIngest(
  request: Request,
  env: WorkerEnv,
  ctx: ExecutionContext,
): Promise<Response> {
  const secret = env.AI_KNOWLEDGE_INGEST_SECRET?.trim();
  if (!secret) {
    return Response.json(
      { error: "Knowledge ingest is not configured" },
      { status: 503 },
    );
  }
  if (request.headers.get("x-ai-knowledge-ingest-secret") !== secret) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (request.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = ingestBodySchema.safeParse(json);
  if (!parsed.success) {
    return Response.json(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const services = createKnowledgeServices(env);
  try {
    const result = await services.ingestion.ingest(parsed.data);
    return Response.json({ ok: true, result });
  } catch (err) {
    return Response.json(
      {
        error: "Ingest failed",
        detail: err instanceof Error ? err.message : "unknown",
      },
      { status: 500 },
    );
  } finally {
    ctx.waitUntil(services.disconnect());
  }
}