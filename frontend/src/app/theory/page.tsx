import type { Metadata } from "next";
import { Suspense } from "react";

import { QuizCatalogPage } from "@/features/quizzes/components/quiz-catalog-page";
import { TheoryCatalogPageSkeleton } from "@/features/theory/components/theory-catalog-skeleton";
import { THEORY_BASE_PATH } from "@/lib/learning-paths";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "თეორიის ბილეთები",
  path: THEORY_BASE_PATH,
  description:
    "თეორიის ბილეთები და ოფიციალური გამოცდის სიმულაცია — B, AM და A კატეგორია.",
  keywords: ["თეორია", "ბილეთები", "გამოცდა", "საგზაო წესები"],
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