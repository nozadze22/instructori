import type { Metadata } from "next";
import { Suspense } from "react";

import { LoadingFallback } from "@/components/shared/loading";
import { KviziPage } from "@/features/kvizi/components/kvizi-page";
import { KVIZI_BASE_PATH } from "@/lib/learning-paths";
import { THEORY_QUIZ_SEO_KEYWORDS } from "@/lib/seo-theory";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "ქვიზი — პრაქტიკული გამოცდა 20 კითხვა",
  path: KVIZI_BASE_PATH,
  description:
    "სარჩევის ქვიზი პრაქტიკული გამოცდის მომზადებისთვის — 20 კითხვა ონლაინ, ცალკე თეორიის ბილეთების კატალოგისგან. უფასო სწავლა instructorebi.com-ზე.",
  keywords: [...THEORY_QUIZ_SEO_KEYWORDS],
});

export default function Page() {
  return (
    <Suspense fallback={<LoadingFallback message="იტვირთება..." />}>
      <KviziPage />
    </Suspense>
  );
}