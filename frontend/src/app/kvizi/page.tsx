import type { Metadata } from "next";
import { Suspense } from "react";

import { LoadingFallback } from "@/components/shared/loading";
import { KviziPage } from "@/features/kvizi/components/kvizi-page";
import { KVIZI_BASE_PATH } from "@/lib/learning-paths";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "ქვიზი",
  path: KVIZI_BASE_PATH,
  description:
    "პრაქტიკული გამოცდის ქვიზი — 20 კითხვა. ცალკე თეორიის ბილეთებისგან.",
  keywords: ["ქვიზი", "პრაქტიკული გამოცდა", "კითხვები"],
});

export default function Page() {
  return (
    <Suspense fallback={<LoadingFallback message="იტვირთება..." />}>
      <KviziPage />
    </Suspense>
  );
}