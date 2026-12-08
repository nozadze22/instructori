"use client";

import type { ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

import { LoadingFallback } from "@/components/shared/loading";
import { useGetMe } from "@/features/auth/login/hooks/login";
import { fetchBankDemoEligibility } from "@/features/bank-demo/api/bank-demo";
import { useQuery } from "@tanstack/react-query";
import { canAccessBankDemoFrontend } from "@/lib/route-access";

export default function BankDemoLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: me, isLoading: meLoading } = useGetMe();

  const eligibility = useQuery({
    queryKey: ["bank-demo", "eligibility"],
    queryFn: fetchBankDemoEligibility,
    enabled: Boolean(me?.role === "INSTRUCTOR"),
    staleTime: 30_000,
  });

  const allowed =
    me &&
    canAccessBankDemoFrontend(me) &&
    eligibility.data?.eligible === true;

  useEffect(() => {
    if (meLoading || eligibility.isLoading) return;
    if (!me || me.role !== "INSTRUCTOR") {
      router.replace("/login");
      return;
    }
    if (!allowed) {
      router.replace(
        me.accessStatus === "PENDING" ? "/packages" : "/profile",
      );
    }
  }, [
    allowed,
    eligibility.isLoading,
    me,
    meLoading,
    pathname,
    router,
  ]);

  if (meLoading || eligibility.isLoading || !allowed) {
    return <LoadingFallback />;
  }

  return <>{children}</>;
}