import { aiAdminApiRequest } from "@/lib/ai-admin-api";
import type {
  AiKnowledgeCategory,
  AiKnowledgeFormat,
} from "@/features/admin-ai-knowledge/lib/knowledge-categories";

export type AiKnowledgeDocumentListItem = {
  id: string;
  slug: string;
  version: number;
  title: string;
  category: AiKnowledgeCategory;
  format: AiKnowledgeFormat;
  locale: string;
  status: string;
  chunkCount: number;
  createdAt: string;
  updatedAt: string;
};

export type IngestKnowledgePayload = {
  slug: string;
  title: string;
  category: AiKnowledgeCategory;
  format: AiKnowledgeFormat;
  locale: string;
  rawContent: string;
  metadata?: { sourceFileName?: string };
};

export async function listAiKnowledgeDocuments(params?: {
  q?: string;
  category?: string;
  status?: string;
}): Promise<AiKnowledgeDocumentListItem[]> {
  const search = new URLSearchParams();
  if (params?.q) search.set("q", params.q);
  if (params?.category) search.set("category", params.category);
  if (params?.status) search.set("status", params.status);
  const qs = search.toString();
  const json = await aiAdminApiRequest<{ documents: AiKnowledgeDocumentListItem[] }>(
    `/v1/admin/knowledge/documents${qs ? `?${qs}` : ""}`,
    { method: "GET" },
  );
  return json.documents;
}

export async function getAiKnowledgeDocument(slug: string) {
  return aiAdminApiRequest<{
    document: AiKnowledgeDocumentListItem & {
      fullContent: string;
      sourceUri: string | null;
      sourceFileName: string | null;
      chunkPreview: Array<{
        chunkIndex: number;
        tokenEstimate: number | null;
        content: string;
      }>;
      versions: Array<{
        id: string;
        version: number;
        status: string;
        contentHash: string;
        createdAt: string;
      }>;
    };
  }>(`/v1/admin/knowledge/documents/${encodeURIComponent(slug)}`, {
    method: "GET",
  });
}

export async function ingestAiKnowledgeDocument(body: IngestKnowledgePayload) {
  return aiAdminApiRequest<{
    ok: true;
    result: {
      documentId: string;
      slug: string;
      version: number;
      chunkCount: number;
      embeddedCount: number;
      reusedEmbeddings: number;
    };
  }>("/v1/admin/knowledge/documents", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function archiveAiKnowledgeDocument(slug: string) {
  return aiAdminApiRequest<{ ok: true; status: string }>(
    `/v1/admin/knowledge/documents/${encodeURIComponent(slug)}/archive`,
    { method: "PATCH" },
  );
}

export async function deleteAiKnowledgeDocument(slug: string) {
  return aiAdminApiRequest<{ ok: true; deleted: boolean }>(
    `/v1/admin/knowledge/documents/${encodeURIComponent(slug)}`,
    { method: "DELETE" },
  );
}

export async function testAiKnowledgeSearch(body: {
  query: string;
  topK?: number;
  category?: AiKnowledgeCategory;
}) {
  return aiAdminApiRequest<{
    ok: true;
    result: {
      query: string;
      hits: Array<{
        documentTitle: string;
        documentSlug: string;
        similarity: number;
        content: string;
      }>;
    };
  }>("/v1/admin/knowledge/search", {
    method: "POST",
    body: JSON.stringify(body),
  });
}