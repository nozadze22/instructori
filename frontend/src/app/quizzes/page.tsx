import type { Metadata } from "next";
import { Suspense } from "react";

import { LoadingFallback } from "@/components/shared/loading";
import { QuizCatalogPage } from "@/features/quizzes/components/quiz-catalog-page";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "თეორიის ბილეთები",
  path: "/quizzes",
  description:
    "უფასო თეორიის ბილეთები სწავლის რეჟიმით და ოფიციალური გამოცდის სიმულაცია.",
  keywords: ["თეორია", "ბილეთები", "გამოცდა", "საგზაო წესები"],
});

export default function QuizzesPage() {
  return (
    <Suspense fallback={<LoadingFallback message="ბილეთები იტვირთება..." />}>
      <QuizCatalogPage />
    </Suspense>
  );
}
