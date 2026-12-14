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
    "თეორიის ბილეთები და ოფიციალური გამოცდის სიმულაცია — B კატეგორია.",
  keywords: ["თეორია", "ბილეთები", "გამოცდა", "საგზაო წესები"],
});

export default function TheoryPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-background px-4 py-10 md:px-6">
          <div className="mx-auto max-w-5xl space-y-6">
            <div className="h-10 w-48 animate-pulse rounded-xl bg-muted/60" />
            <TheoryCatalogPageSkeleton />
          </div>
        </main>
      }
    >
      <QuizCatalogPage />
    </Suspense>
  );
}