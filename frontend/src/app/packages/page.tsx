import type { Metadata } from "next";
import { Suspense } from "react";

import { LoadingFallback } from "@/components/shared/loading";
import { InstructorPackagesPage } from "@/features/payments/components/instructor-packages-page";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "პაკეტების არჩევა",
  path: "/packages",
  description: "აირჩიეთ ინსტრუქტორის პაკეტი Instructorebi-ზე",
});

export default function Page() {
  return (
    <main className="min-h-[calc(100dvh-3.5rem)] bg-surface-lowest">
      <Suspense fallback={<LoadingFallback />}>
        <InstructorPackagesPage />
      </Suspense>
    </main>
  );
}