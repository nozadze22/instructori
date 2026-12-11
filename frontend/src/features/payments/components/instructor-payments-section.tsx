"use client";

import Link from "next/link";
import { Package } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FeaturedPlacementCheckout } from "@/features/payments/components/featured-placement-checkout";

export function InstructorPaymentsSection() {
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
          <Button render={<Link href="/packages" />} nativeButton={false}>
            პაკეტების კატალოგი
          </Button>
        </CardContent>
      </Card>
      <FeaturedPlacementCheckout />
    </>
  );
}
