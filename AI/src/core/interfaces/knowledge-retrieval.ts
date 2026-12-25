export const KNOWLEDGE_SOURCE_CATEGORIES = [
  "PLATFORM",
  "DRIVING_EXAM",
  "FAQ",
  "RULES",
  "INSTRUCTOR_DOCS",
  "HELP",
] as const;

export type KnowledgeSourceCategory =
  (typeof KNOWLEDGE_SOURCE_CATEGORIES)[number];

export type KnowledgeSearchInput = {
  query: string;
  topK?: number | undefined;
  category?: KnowledgeSourceCategory | undefined;
  locale?: string | undefined;
  documentSlug?: string | undefined;
};

export type KnowledgeSearchHit = {
  chunkId: string;
  documentId: string;
  documentSlug: string;
  documentTitle: string;
  category: KnowledgeSourceCategory;
  chunkIndex: number;
  content: string;
  similarity: number;
};

export type KnowledgeSearchResult = {
  query: string;
  hits: KnowledgeSearchHit[];
  sources: Array<{
    documentSlug: string;
    documentTitle: string;
    chunkIndexes: number[];
  }>;
};

export type RagContextBlock = {
  contextText: string;
  sources: KnowledgeSearchResult["sources"];
  hitCount: number;
};

export interface KnowledgeRetrievalService {
  search(input: KnowledgeSearchInput): Promise<KnowledgeSearchResult>;
  buildRagContext(input: KnowledgeSearchInput): Promise<RagContextBlock>;
}