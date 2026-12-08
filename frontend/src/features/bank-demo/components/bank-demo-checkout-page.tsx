"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, FlaskConical } from "lucide-react";

import { Button } from "@/components/ui/button";
import { fetchBankDemoSession } from "@/features/bank-demo/api/bank-demo";
import {
  PageEyebrow,
  PageFrame,
  PageHeader,
} from "@/features/instructor/components/page-frame";
import {
  CheckoutEmptyState,
  CheckoutSummaryCard,
  CheckoutSummarySkeleton,
  formatPackageDuration,
  PackageSelectionSteps,
  PackagesCatalogShell,
} from "@/features/payments/components/package-plan-catalog-ui";

type Props = {
  sessionId: string;
};

export function BankDemoCheckoutPage({ sessionId }: Props) {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["bank-demo", "session", sessionId],
    queryFn: () => fetchBankDemoSession(sessionId),
  });

  if (isLoading) {
    return (
      <PackagesCatalogShell>
        <PageFrame ambient={false}>
          <CheckoutSummarySkeleton />
        </PageFrame>
      </PackagesCatalogShell>
    );
  }

  if (isError || !data?.session) {
    return (
      <PackagesCatalogShell>
        <PageFrame ambient={false}>
          <CheckoutEmptyState
            message={
              error instanceof Error ? error.message : "სესია ვერ მოიძებნა"
            }
            action={
              <Button
                variant="outline"
                className="rounded-xl"
                render={<Link href="/packages" />}
                nativeButton={false}
              >
                დემო პაკეტებზე დაბრუნება
              </Button>
            }
          />
        </PageFrame>
      </PackagesCatalogShell>
    );
  }

  const { session } = data;

  return (
    <PackagesCatalogShell>
      <PageFrame ambient={false}>
        <div className="mx-auto max-w-3xl text-center">
          <PageHeader
            className="flex-col items-center text-center sm:items-center"
            eyebrow={
              <PageEyebrow icon={<FlaskConical className="size-3.5" />}>
                დემო გადახდა
              </PageEyebrow>
            }
            title="გადახდის დადასტურება"
            description="დემო რეჟიმი — რეალური თანხა არ ჩამოგეჭრებათ."
          />
          <PackageSelectionSteps activeIndex={2} />
        </div>

        <div className="mt-10">
          <CheckoutSummaryCard
            title={session.serviceName}
            subtitle={`შეკვეთა ${session.orderReference} · ${formatPackageDuration(session.durationDays)}`}
            priceGel={session.priceGel}
            notice={
              <p className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2.5 text-center text-sm leading-relaxed text-amber-950 dark:text-amber-100">
                სატესტო გადახდა — ეს ვიზუალური დემონსტრაციაა. პაკეტი ავტომატურად
                არ აიქტიურდება.
              </p>
            }
          >
            <div className="flex flex-col gap-3">
              <Button
                size="lg"
                className="h-12 w-full rounded-xl shadow-lg shadow-primary/20"
                nativeButton={false}
                render={<Link href={`/bank-demo/pay/${session.id}`} />}
              >
                გადახდის გვერდზე გადასვლა
                <ArrowRight className="size-4" aria-hidden />
              </Button>
              <Button
                variant="outline"
                className="h-11 w-full rounded-xl"
                nativeButton={false}
                render={<Link href="/packages" />}
              >
                <ArrowLeft className="size-4" aria-hidden />
                უკან
              </Button>
            </div>
          </CheckoutSummaryCard>
        </div>
      </PageFrame>
    </PackagesCatalogShell>
  );
}