import { Suspense } from "react";

import { LoadingFallback } from "@/components/shared/loading";
import { CheckEmailScreen } from "@/features/auth/verify-email/components/check-email-screen";

export default function RegisterCheckEmailPage() {
  return (
    <Suspense
      fallback={<LoadingFallback />}
    >
      <CheckEmailScreen />
    </Suspense>
  );
}
