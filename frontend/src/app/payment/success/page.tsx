import type { Metadata } from "next";
import { Suspense } from "react";

import { LoadingFallback } from "@/components/shared/loading";
import { PaymentSuccessStatusPage } from "@/features/payments/components/payment-status-pages";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "გადახდის სტატუსი",
  path: "/payment/success",
  description: "გადახდის დადასტურება — Instructorebi",
});

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <PaymentSuccessStatusPage />
    </Suspense>
  );
}