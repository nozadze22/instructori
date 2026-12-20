import type { Metadata } from "next";
import { Suspense } from "react";

import { LearningResourceJsonLd } from "@/components/seo/learning-resource-json-ld";
import { LoadingFallback } from "@/components/shared/loading";
import { QuizDetailPage } from "@/features/quizzes/components/quiz-detail-page";
import {
  buildLearningResourceJsonLd,
  fetchPracticeQuizForSeo,
  practiceQuizDescriptionForSeo,
  practiceQuizTitleForSeo,
  THEORY_QUIZ_SEO_KEYWORDS,
} from "@/lib/seo-theory";
import { buildPageMetadata } from "@/lib/seo";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const quiz = await fetchPracticeQuizForSeo(slug);
  const path = `/quizzes/${slug}`;

  if (!quiz) {
    return buildPageMetadata({
      title: "ქვიზი — პრაქტიკული გამოცდა",
      path,
      description: "ონლაინ ქვიზი მართვის თეორიისა და პრაქტიკული გამოცდის მომზადებისთვის.",
      keywords: [...THEORY_QUIZ_SEO_KEYWORDS],
    });
  }

  return buildPageMetadata({
    title: practiceQuizTitleForSeo(quiz),
    description: practiceQuizDescriptionForSeo(quiz),
    path,
    keywords: [
      ...THEORY_QUIZ_SEO_KEYWORDS,
      quiz.title,
      `${quiz.questionCount} კითხვა`,
    ],
  });
}

export default async function QuizSlugPage({ params }: PageProps) {
  const { slug } = await params;
  const quiz = await fetchPracticeQuizForSeo(slug);
  const path = `/quizzes/${slug}`;
  const jsonLd =
    quiz != null
      ? buildLearningResourceJsonLd({
          name: practiceQuizTitleForSeo(quiz),
          description: practiceQuizDescriptionForSeo(quiz),
          path,
          questionCount: quiz.questionCount,
        })
      : null;

  return (
    <>
      {jsonLd ? <LearningResourceJsonLd data={jsonLd} /> : null}
      <Suspense fallback={<LoadingFallback message="იტვირთება..." />}>
        <QuizDetailPage slug={slug} />
      </Suspense>
    </>
  );
}