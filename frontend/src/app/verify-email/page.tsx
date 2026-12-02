import { Suspense } from "react";

import { LoadingFallback } from "@/components/shared/loading";
import { VerifyEmailHandler } from "@/features/auth/verify-email/components/verify-email-handler";

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={<LoadingFallback />}
    >
      <VerifyEmailHandler />
    </Suspense>
  );
}
