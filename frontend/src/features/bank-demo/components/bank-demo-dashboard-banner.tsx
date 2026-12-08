"use client";

import Link from "next/link";
import { Building2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { fetchBankDemoEligibility } from "@/features/bank-demo/api/bank-demo";

export function BankDemoDashboardBanner() {
  const { data, isLoading } = useQuery({
    queryKey: ["bank-demo", "eligibility"],
    queryFn: fetchBankDemoEligibility,
    staleTime: 60_000,
  });

  if (isLoading || !data?.eligible) {
    return null;
  }

  return (
    <Card className="border-amber-500/30 bg-amber-500/8">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Building2 className="size-5 text-amber-600 dark:text-amber-400" />
          ბანკის დემო გადახდა
        </CardTitle>
        <CardDescription>
          დემო რეჟიმი — რეალური თანხა არ ჩამოგეჭრებათ. აირჩიეთ პაკეტი და გადაატესტეთ
          გადახდის ვიზუალი.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button
          render={<Link href="/bank-demo/packages" />}
          nativeButton={false}
        >
          პაკეტების ნახვა
        </Button>
      </CardContent>
    </Card>
  );
}