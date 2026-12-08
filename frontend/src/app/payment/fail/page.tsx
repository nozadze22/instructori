import type { Metadata } from "next";
import { Suspense } from "react";

import { LoadingFallback } from "@/components/shared/loading";
import { PaymentFailStatusPage } from "@/features/payments/components/payment-status-pages";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "გადახდა ვერ შესრულდა",
  path: "/payment/fail",
  description: "გადახდის შეცდომა — Instructorebi",
});

export default function PaymentFailPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <PaymentFailStatusPage />
    </Suspense>
  );
}