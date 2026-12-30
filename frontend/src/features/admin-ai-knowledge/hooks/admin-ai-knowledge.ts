"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  archiveAiKnowledgeDocument,
  deleteAiKnowledgeDocument,
  getAiKnowledgeDocument,
  ingestAiKnowledgeDocument,
  listAiKnowledgeDocuments,
  testAiKnowledgeSearch,
  type IngestKnowledgePayload,
} from "@/features/admin-ai-knowledge/api/admin-ai-knowledge";
import { humanizeApiError } from "@/lib/api-errors";

export const adminAiKnowledgeQueryKey = ["admin", "ai-knowledge"] as const;

function invalidateAiKnowledge(queryClient: ReturnType<typeof useQueryClient>) {
  void queryClient.invalidateQueries({ queryKey: adminAiKnowledgeQueryKey });
}

export function useAdminAiKnowledgeList(params?: {
  q?: string;
  category?: string;
  status?: string;
}) {
  return useQuery({
    queryKey: [...adminAiKnowledgeQueryKey, "list", params ?? {}],
    queryFn: () => listAiKnowledgeDocuments(params),
  });
}

export function useAdminAiKnowledgeDocument(slug: string) {
  return useQuery({
    queryKey: [...adminAiKnowledgeQueryKey, "detail", slug],
    queryFn: () => getAiKnowledgeDocument(slug),
    enabled: Boolean(slug),
  });
}

export function useIngestAiKnowledgeDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: IngestKnowledgePayload) => ingestAiKnowledgeDocument(body),
    onSuccess: (data) => {
      toast.success(
        `შენახულია · v${data.result.version} · ${data.result.chunkCount} chunk`,
      );
      invalidateAiKnowledge(queryClient);
    },
    onError: (error) => {
      toast.error(humanizeApiError(error));
    },
  });
}

export function useArchiveAiKnowledgeDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (slug: string) => archiveAiKnowledgeDocument(slug),
    onSuccess: () => {
      toast.success("დოკუმენტი არქივში გადავიდა");
      invalidateAiKnowledge(queryClient);
    },
    onError: (error) => {
      toast.error(humanizeApiError(error));
    },
  });
}

export function useDeleteAiKnowledgeDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (slug: string) => deleteAiKnowledgeDocument(slug),
    onSuccess: () => {
      toast.success("დოკუმენტი წაიშალა");
      invalidateAiKnowledge(queryClient);
    },
    onError: (error) => {
      toast.error(humanizeApiError(error));
    },
  });
}

export function useTestAiKnowledgeSearch() {
  return useMutation({
    mutationFn: testAiKnowledgeSearch,
    onError: (error) => {
      toast.error(humanizeApiError(error));
    },
  });
}