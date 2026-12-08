"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";

import { LoadingFallback } from "@/components/shared/loading";
import { useGetMe } from "@/features/auth/login/hooks/login";
import { fetchBankDemoEligibility } from "@/features/bank-demo/api/bank-demo";

export function BankDemoResultGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { data: me, isLoading: meLoading } = useGetMe();
  const eligibility = useQuery({
    queryKey: ["bank-demo", "eligibility"],
    queryFn: fetchBankDemoEligibility,
    enabled: Boolean(me?.role === "INSTRUCTOR"),
  });

  useEffect(() => {
    if (meLoading || eligibility.isLoading) return;
    if (!me || me.role !== "INSTRUCTOR" || !eligibility.data?.eligible) {
      router.replace(me?.accessStatus === "ACTIVE" ? "/dashboard" : "/packages");
    }
  }, [eligibility.data?.eligible, eligibility.isLoading, me, meLoading, router]);

  if (meLoading || eligibility.isLoading || !eligibility.data?.eligible) {
    return <LoadingFallback />;
  }

  return <>{children}</>;
}