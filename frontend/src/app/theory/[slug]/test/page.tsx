import type { Metadata } from "next";
import { Suspense } from "react";

import { LoadingFallback } from "@/components/shared/loading";
import { QuizTicketTestPage } from "@/features/quizzes/components/quiz-ticket-test-page";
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
    title: "გამოცადე შენი თავი",
    path: `${THEORY_BASE_PATH}/${slug}/test`,
    description: "ბილეთის კითხვები საკუთარი თავის შემოწმების რეჟიმში.",
  });
}

export default async function TheoryTicketTestRoute({ params }: PageProps) {
  const { slug } = await params;
  return (
    <Suspense fallback={<LoadingFallback message="იტვირთება..." />}>
      <QuizTicketTestPage slug={slug} />
    </Suspense>
  );
}