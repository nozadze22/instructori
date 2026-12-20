import type { Metadata } from "next";
import { Suspense } from "react";

import { LoadingFallback } from "@/components/shared/loading";
import { QuizCatalogPage } from "@/features/quizzes/components/quiz-catalog-page";
import { THEORY_BASE_PATH } from "@/lib/learning-paths";
import { THEORY_QUIZ_SEO_KEYWORDS } from "@/lib/seo-theory";
import { buildPageMetadata } from "@/lib/seo";

/** Legacy URL — canonical points at `/theory`. */
export const metadata: Metadata = buildPageMetadata({
  title: "თეორიის ბილეთები",
  path: THEORY_BASE_PATH,
  description:
    "უფასო თეორიის ბილეთები სწავლის რეჟიმით და ოფიციალური გამოცდის სიმულაცია.",
  keywords: [...THEORY_QUIZ_SEO_KEYWORDS],
});

export default function QuizzesPage() {
  return (
    <Suspense fallback={<LoadingFallback message="ბილეთები იტვირთება..." />}>
      <QuizCatalogPage />
    </Suspense>
  );
}