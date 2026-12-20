import type { Metadata } from "next";
import { Suspense } from "react";

import { QuizCatalogPage } from "@/features/quizzes/components/quiz-catalog-page";
import { TheoryCatalogPageSkeleton } from "@/features/theory/components/theory-catalog-skeleton";
import { THEORY_BASE_PATH } from "@/lib/learning-paths";
import { THEORY_QUIZ_SEO_KEYWORDS } from "@/lib/seo-theory";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "თეორიის ბილეთები ონლაინ — გამოცდის მომზადება",
  path: THEORY_BASE_PATH,
  description:
    "უფასო თეორიის ბილეთები B, AM, A და სხვა კატეგორიებზე. სწავლა, თავის შემოწმება და ოფიციალური გამოცდის სიმულაცია (30 კითხვა) — instructorebi.com.",
  keywords: [...THEORY_QUIZ_SEO_KEYWORDS],
});

export default function TheoryPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-surface px-4 py-8 md:px-6">
          <div className="mx-auto max-w-[90rem]">
            <TheoryCatalogPageSkeleton />
          </div>
        </main>
      }
    >
      <QuizCatalogPage />
    </Suspense>
  );
}