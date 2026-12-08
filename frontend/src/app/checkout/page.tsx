import type { Metadata } from "next";
import { Suspense } from "react";

import { LoadingFallback } from "@/components/shared/loading";
import { InstructorCheckoutPage } from "@/features/payments/components/instructor-checkout-page";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "გადახდის დადასტურება",
  path: "/checkout",
  description: "შეკვეთის შეჯამება და გადახდა",
});

export default function Page() {
  return (
    <main className="min-h-[calc(100dvh-3.5rem)] bg-surface-lowest">
      <Suspense fallback={<LoadingFallback />}>
        <InstructorCheckoutPage />
      </Suspense>
    </main>
  );
}