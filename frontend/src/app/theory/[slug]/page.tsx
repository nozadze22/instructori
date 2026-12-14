import type { Metadata } from "next";
import { Suspense } from "react";

import { LoadingFallback } from "@/components/shared/loading";
import { QuizDetailPage } from "@/features/quizzes/components/quiz-detail-page";
import { THEORY_BASE_PATH } from "@/lib/learning-paths";
import { buildPageMetadata } from "@/lib/seo";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  return buildPageMetadata({
    title: "თეორიის ბილეთი",
    path: `${THEORY_BASE_PATH}/${slug}`,
    description: "თეორიის ბილეთი სწავლის რეჟიმით.",
  });
}

export default async function TheoryTicketPage({ params }: PageProps) {
  const { slug } = await params;
  return (
    <Suspense fallback={<LoadingFallback message="იტვირთება..." />}>
      <QuizDetailPage slug={slug} />
    </Suspense>
  );
}