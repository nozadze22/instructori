"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { LoadingRow } from "@/components/shared/loading";
import { useGetMe } from "@/features/auth/login/hooks/login";
import { appHomeForUser } from "@/lib/auth-paths";

/** Legacy URL — instructors use /profile, not the old dashboard shell. */
export default function InstructorDashboardRedirectPage() {
  const router = useRouter();
  const { data: me, isLoading } = useGetMe();

  useEffect(() => {
    if (isLoading) return;
    if (!me) {
      router.replace("/login?next=/dashboard");
      return;
    }
    router.replace(appHomeForUser(me));
  }, [isLoading, me, router]);

  return (
    <LoadingRow
      className="py-16 text-sm"
      size={20}
      message="გადამისამართება..."
    />
  );
}