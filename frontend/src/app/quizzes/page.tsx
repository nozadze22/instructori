import type { Metadata } from "next";

import { QuizCatalogPage } from "@/features/quizzes/components/quiz-catalog-page";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "ვიქტორინები",
  path: "/quizzes",
  description:
    "Instructorebi ვიქტორინები — 20 კითხვა საგზაო წესებსა და გამოცდის მომზადებაზე.",
  keywords: ["ვიქტორინა", "ტესტი", "საგზაო წესები"],
});

export default function QuizzesPage() {
  return <QuizCatalogPage />;
}
