import type { Metadata } from "next";
import { Suspense } from "react";

import { LoadingFallback } from "@/components/shared/loading";
import { ResetPasswordForm } from "@/features/auth/password-reset/components/reset-password-form";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "ახალი პაროლი",
  path: "/reset-password",
  description: "დააყენე ახალი პაროლი Instructorebi ანგარიშისთვის.",
  noIndex: true,
});

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <ResetPasswordForm />
    </Suspense>
  );
}