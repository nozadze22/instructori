"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  archiveAiKnowledgeDocument,
  getAiKnowledgeDocument,
  ingestAiKnowledgeDocument,
  listAiKnowledgeDocuments,
  testAiKnowledgeSearch,
  type IngestKnowledgePayload,
} from "@/features/admin-ai-knowledge/api/admin-ai-knowledge";
import { humanizeApiError } from "@/lib/api-errors";

const queryKey = ["admin", "ai-knowledge"] as const;

export function useAdminAiKnowledgeList(params?: {
  q?: string;
  category?: string;
  status?: string;
}) {
  return useQuery({
    queryKey: [...queryKey, "list", params ?? {}],
    queryFn: () => listAiKnowledgeDocuments(params),
  });
}

export function useAdminAiKnowledgeDocument(slug: string) {
  return useQuery({
    queryKey: [...queryKey, "detail", slug],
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
      void queryClient.invalidateQueries({ queryKey });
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
      void queryClient.invalidateQueries({ queryKey });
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