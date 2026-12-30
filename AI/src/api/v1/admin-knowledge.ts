import { z } from "zod";
import { createKnowledgeServices } from "../../knowledge/create-knowledge-services.js";
import { ingestDocumentInputSchema } from "../../knowledge/ingestion/document-validation.js";
import { createRequestGateway } from "../../gateway/create-request-gateway.js";
import { GatewayError } from "../../gateway/errors/gateway-errors.js";
import { PERMISSIONS } from "../../gateway/auth/authorization-service.js";
import type { WorkerEnv } from "../../env.js";
import { logEvent } from "../../observability/logger.js";
import type { AuthenticatedPrincipal } from "../../gateway/auth/authentication-service.js";
import { KNOWLEDGE_SOURCE_CATEGORIES } from "../../core/interfaces/knowledge-retrieval.js";

function assertAdminPrincipal(principal: AuthenticatedPrincipal): void {
  const role =
    principal.source === "jwt"
      ? principal.user.role
      : principal.source === "dev-headers"
        ? principal.role
        : null;
  if (role !== "ADMIN") {
    throw new GatewayError(
      "FORBIDDEN",
      "Only admins can manage the AI knowledge base",
    );
  }
}

function assertKnowledgeWrite(permissions: readonly string[]): void {
  if (!permissions.includes(PERMISSIONS.KNOWLEDGE_WRITE)) {
    throw new GatewayError(
      "FORBIDDEN",
      "Missing permission to manage knowledge",
    );
  }
}

export async function handleAdminKnowledgeRoute(
  request: Request,
  env: WorkerEnv,
  agentId: string,
  segments: string[],
): Promise<Response> {
  const gateway = await createRequestGateway({ request, agentId, env });
  assertAdminPrincipal(gateway.principal);
  assertKnowledgeWrite(gateway.execution.permissions);

  const services = createKnowledgeServices(env);
  try {
    // /api/v1/admin/knowledge/documents
  // /api/v1/admin/knowledge/documents/:slug
  // /api/v1/admin/knowledge/documents/:slug/archive
  // /api/v1/admin/knowledge/search
    if (segments[3] !== "knowledge") {
      return Response.json({ error: "Not found" }, { status: 404 });
    }

    const resource = segments[4];
    const slug = segments[5] ? decodeURIComponent(segments[5]) : undefined;

    if (resource === "documents" && !slug && request.method === "GET") {
      return await listDocuments(request, services);
    }

    if (resource === "documents" && !slug && request.method === "POST") {
      return await ingestDocument(request, services);
    }

    if (
      resource === "documents" &&
      slug &&
      segments[6] === "archive" &&
      request.method === "PATCH"
    ) {
      return await archiveDocument(slug, services);
    }

    if (resource === "documents" && slug && request.method === "DELETE") {
      return await deleteDocument(slug, services);
    }

    if (resource === "documents" && slug && request.method === "GET") {
      return await getDocument(slug, services);
    }

    if (resource === "search" && request.method === "POST") {
      return await testSearch(request, services);
    }

    return Response.json({ error: "Not found" }, { status: 404 });
  } finally {
    await services.disconnect();
  }
}

async function listDocuments(
  request: Request,
  services: ReturnType<typeof createKnowledgeServices>,
): Promise<Response> {
  const url = new URL(request.url);
  const category = url.searchParams.get("category")?.trim() || undefined;
  const status = url.searchParams.get("status")?.trim() || undefined;
  const q = url.searchParams.get("q")?.trim().toLowerCase() || undefined;

  const rows = await services.prisma.knowledgeDocument.findMany({
    where: {
      ...(category ? { category: category as never } : {}),
      ...(status ? { status: status as never } : {}),
    },
    orderBy: [{ slug: "asc" }, { version: "desc" }],
    include: {
      _count: { select: { chunks: true } },
    },
  });

  const latestBySlug = new Map<string, (typeof rows)[number]>();
  for (const row of rows) {
    if (!latestBySlug.has(row.slug)) {
      latestBySlug.set(row.slug, row);
    }
  }

  let items = [...latestBySlug.values()];
  if (q) {
    items = items.filter(
      (doc) =>
        doc.title.toLowerCase().includes(q) ||
        doc.slug.toLowerCase().includes(q),
    );
  }

  items.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());

  return Response.json({
    documents: items.map((doc) => ({
      id: doc.id,
      slug: doc.slug,
      version: doc.version,
      title: doc.title,
      category: doc.category,
      format: doc.format,
      locale: doc.locale,
      status: doc.status,
      chunkCount: doc._count.chunks,
      createdAt: doc.createdAt.toISOString(),
      updatedAt: doc.updatedAt.toISOString(),
    })),
  });
}

async function getDocument(
  slug: string,
  services: ReturnType<typeof createKnowledgeServices>,
): Promise<Response> {
  const doc = await services.prisma.knowledgeDocument.findFirst({
    where: { slug },
    orderBy: { version: "desc" },
    include: {
      chunks: {
        orderBy: { chunkIndex: "asc" },
        select: {
          chunkIndex: true,
          content: true,
          tokenEstimate: true,
        },
      },
      _count: { select: { chunks: true } },
    },
  });

  if (!doc) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  const versions = await services.prisma.knowledgeDocument.findMany({
    where: { slug },
    orderBy: { version: "desc" },
    select: {
      id: true,
      version: true,
      status: true,
      contentHash: true,
      createdAt: true,
    },
  });

  const fullContent = doc.chunks.map((c) => c.content).join("\n\n");
  const metadata =
    doc.metadata && typeof doc.metadata === "object" && !Array.isArray(doc.metadata)
      ? (doc.metadata as Record<string, unknown>)
      : null;
  const sourceFileName =
    typeof metadata?.sourceFileName === "string" ? metadata.sourceFileName : null;

  return Response.json({
    document: {
      id: doc.id,
      slug: doc.slug,
      version: doc.version,
      title: doc.title,
      category: doc.category,
      format: doc.format,
      locale: doc.locale,
      status: doc.status,
      chunkCount: doc._count.chunks,
      sourceUri: doc.sourceUri,
      sourceFileName,
      fullContent,
      createdAt: doc.createdAt.toISOString(),
      updatedAt: doc.updatedAt.toISOString(),
      chunkPreview: doc.chunks.map((c) => ({
        chunkIndex: c.chunkIndex,
        tokenEstimate: c.tokenEstimate,
        content:
          c.content.length > 600 ? `${c.content.slice(0, 597)}…` : c.content,
      })),
      versions,
    },
  });
}

async function deleteDocument(
  slug: string,
  services: ReturnType<typeof createKnowledgeServices>,
): Promise<Response> {
  const existing = await services.prisma.knowledgeDocument.count({
    where: { slug },
  });
  if (existing === 0) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  await services.prisma.knowledgeDocument.deleteMany({ where: { slug } });
  logEvent("info", "knowledge.admin.delete", { slug });

  return Response.json({ ok: true, deleted: true });
}

async function ingestDocument(
  request: Request,
  services: ReturnType<typeof createKnowledgeServices>,
): Promise<Response> {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = ingestDocumentInputSchema.safeParse(json);
  if (!parsed.success) {
    return Response.json(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const result = await services.ingestion.ingest(parsed.data);
  logEvent("info", "knowledge.admin.ingest", {
    slug: result.slug,
    version: result.version,
    chunkCount: result.chunkCount,
  });

  return Response.json({ ok: true, result }, { status: 201 });
}

async function archiveDocument(
  slug: string,
  services: ReturnType<typeof createKnowledgeServices>,
): Promise<Response> {
  const latest = await services.prisma.knowledgeDocument.findFirst({
    where: { slug },
    orderBy: { version: "desc" },
    select: { id: true, status: true },
  });

  if (!latest) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  if (latest.status === "ARCHIVED") {
    return Response.json({ ok: true, status: "ARCHIVED" });
  }

  await services.prisma.knowledgeDocument.update({
    where: { id: latest.id },
    data: { status: "ARCHIVED" },
  });

  return Response.json({ ok: true, status: "ARCHIVED" });
}

const testSearchSchema = z.object({
  query: z.string().min(2).max(500),
  topK: z.number().int().min(1).max(10).optional(),
  category: z.enum(KNOWLEDGE_SOURCE_CATEGORIES).optional(),
});

async function testSearch(
  request: Request,
  services: ReturnType<typeof createKnowledgeServices>,
): Promise<Response> {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const body = testSearchSchema.parse(json);
  const result = await services.retrieval.search({
    query: body.query,
    topK: body.topK ?? 5,
    locale: "ka-GE",
    ...(body.category ? { category: body.category } : {}),
  });

  return Response.json({ ok: true, result });
}