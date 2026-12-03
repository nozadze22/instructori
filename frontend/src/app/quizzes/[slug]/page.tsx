import type { Metadata } from "next";

import { QuizDetailPage } from "@/features/quizzes/components/quiz-detail-page";
import { buildPageMetadata } from "@/lib/seo";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  return buildPageMetadata({
    title: "ვიქტორინა",
    path: `/quizzes/${slug}`,
    description: "ვიქტორინის დეტალები და დაწყება.",
  });
}

export default async function QuizSlugPage({ params }: PageProps) {
  const { slug } = await params;
  return <QuizDetailPage slug={slug} />;
}
