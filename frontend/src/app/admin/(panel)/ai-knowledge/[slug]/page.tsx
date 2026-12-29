import { AdminAiKnowledgeDetailPage } from "@/features/admin-ai-knowledge/components/admin-ai-knowledge-detail-page";

export default async function AdminAiKnowledgeDetailRoutePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <AdminAiKnowledgeDetailPage slug={decodeURIComponent(slug)} />;
}