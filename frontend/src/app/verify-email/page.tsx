import { Suspense } from "react";

import { LoadingFallback } from "@/components/shared/loading";
import { VerifyEmailHandler } from "@/features/auth/verify-email/components/verify-email-handler";

/** Never cache — verification tokens are one-time and vary per request. */
export const dynamic = "force-dynamic";

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={<LoadingFallback />}
    >
      <VerifyEmailHandler />
    </Suspense>
  );
}
