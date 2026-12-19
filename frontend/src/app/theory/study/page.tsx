import type { Metadata } from "next";
import { Suspense } from "react";

import { LoadingFallback } from "@/components/shared/loading";
import { TheoryStudyPage } from "@/features/theory/components/theory-study-page";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "თეორიის სწავლა — ყველა კითხვა",
  path: "/theory/study",
  description: "ყველა თეორიის კითხვა თემებით, გვერდებით და შემთხვევითი რეჟიმით.",
});

export default function Page() {
  return (
    <Suspense fallback={<LoadingFallback message="იტვირთება..." />}>
      <TheoryStudyPage />
    </Suspense>
  );
}