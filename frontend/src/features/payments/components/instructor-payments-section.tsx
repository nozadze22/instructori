"use client";

import Link from "next/link";
import { Package } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { BankDemoDashboardBanner } from "@/features/bank-demo/components/bank-demo-dashboard-banner";
import { fetchBankDemoEligibility } from "@/features/bank-demo/api/bank-demo";
import { FeaturedPlacementCheckout } from "@/features/payments/components/featured-placement-checkout";

export function InstructorPaymentsSection() {
  const demo = useQuery({
    queryKey: ["bank-demo", "eligibility"],
    queryFn: fetchBankDemoEligibility,
  });

  if (demo.data?.eligible) {
    return <BankDemoDashboardBanner />;
  }

  return (
    <>
      <Card className="border-primary/15">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Package className="size-5 text-primary" />
            პაკეტები და გადახდა
          </CardTitle>
          <CardDescription>
            აირჩიეთ ან განაახლეთ პაკეტი. გადახდა ხდება ბანკის უსაფრთხო გვერდზე.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            render={<Link href="/packages" />}
            nativeButton={false}
          >
            პაკეტების კატალოგი
          </Button>
        </CardContent>
      </Card>
      <FeaturedPlacementCheckout />
    </>
  );
}