"use client";

import Link from "next/link";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, CreditCard, Loader2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";

import { Button } from "@/components/ui/button";
import { useGetMe } from "@/features/auth/login/hooks/login";
import {
  createBankDemoSession,
  fetchBankDemoEligibility,
} from "@/features/bank-demo/api/bank-demo";
import { fetchPaymentOffer, startCheckout } from "@/features/payments/api/payments";
import {
  PageEyebrow,
  PageFrame,
  PageHeader,
} from "@/features/instructor/components/page-frame";
import { SELECTED_PACKAGE_KEY } from "@/features/payments/components/instructor-packages-page";
import {
  CheckoutEmptyState,
  CheckoutSummaryCard,
  CheckoutSummarySkeleton,
  formatPackageDuration,
  PackageCatalogTrustNote,
  PackageSelectionSteps,
  PackagesCatalogShell,
} from "@/features/payments/components/package-plan-catalog-ui";

export function InstructorCheckoutPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const slugParam = searchParams.get("slug")?.trim() ?? "";
  const { data: me } = useGetMe();

  const demo = useQuery({
    queryKey: ["bank-demo", "eligibility"],
    queryFn: fetchBankDemoEligibility,
  });

  const serviceSlug =
    slugParam ||
    (typeof window !== "undefined"
      ? sessionStorage.getItem(SELECTED_PACKAGE_KEY)
      : null) ||
    "";

  const bankDemoMode =
    demo.data?.eligible === true || me?.bankDemoAccessEnabled === true;

  const offer = useQuery({
    queryKey: ["payments", "offer", serviceSlug],
    queryFn: () => fetchPaymentOffer(serviceSlug),
    enabled: Boolean(serviceSlug && me?.role === "INSTRUCTOR"),
  });

  const checkout = useMutation({
    mutationFn: async () => {
      if (bankDemoMode) {
        return createBankDemoSession(serviceSlug);
      }
      return startCheckout(serviceSlug);
    },
    onSuccess: (data) => {
      if ("checkoutPath" in data) {
        router.push(data.checkoutPath);
        return;
      }
      window.location.href = data.redirectUrl;
    },
  });

  if (demo.isLoading) {
    return (
      <PackagesCatalogShell>
        <PageFrame ambient={false}>
          <CheckoutSummarySkeleton />
        </PageFrame>
      </PackagesCatalogShell>
    );
  }

  if (!serviceSlug) {
    return (
      <PackagesCatalogShell>
        <PageFrame ambient={false}>
          <CheckoutEmptyState
            message="პაკეტი არ არის არჩეული. ჯერ აირჩიეთ პაკეტი კატალოგიდან."
            action={
              <Button
                className="rounded-xl"
                render={<Link href="/packages" />}
                nativeButton={false}
              >
                <ArrowLeft className="size-4" aria-hidden />
                პაკეტების კატალოგი
              </Button>
            }
          />
        </PageFrame>
      </PackagesCatalogShell>
    );
  }

  if (offer.isLoading) {
    return (
      <PackagesCatalogShell>
        <PageFrame ambient={false}>
          <CheckoutSummarySkeleton />
        </PageFrame>
      </PackagesCatalogShell>
    );
  }

  if (offer.isError || !offer.data) {
    return (
      <PackagesCatalogShell>
        <PageFrame ambient={false}>
          <CheckoutEmptyState
            message="პაკეტის ინფორმაცია ვერ ჩაიტვირთა. სცადეთ ხელახლა ან აირჩიეთ სხვა პაკეტი."
            action={
              <Button
                variant="outline"
                className="rounded-xl"
                render={<Link href="/packages" />}
                nativeButton={false}
              >
                პაკეტებზე დაბრუნება
              </Button>
            }
          />
        </PageFrame>
      </PackagesCatalogShell>
    );
  }

  const { serviceName, durationDays, finalPriceGel, catalogPriceGel } =
    offer.data;
  const duration = formatPackageDuration(durationDays);
  const showCatalogCompare =
    catalogPriceGel !== finalPriceGel && catalogPriceGel > 0;

  return (
    <PackagesCatalogShell>
      <PageFrame ambient={false}>
        <div className="mx-auto max-w-3xl text-center">
          <PageHeader
            className="flex-col items-center text-center sm:items-center"
            eyebrow={
              <PageEyebrow icon={<CreditCard className="size-3.5" />}>
                გადახდა
              </PageEyebrow>
            }
            title="შეკვეთის შეჯამება"
            description={
              bankDemoMode
                ? "სატესტო რეჟიმი ბანკის პარტნიორისთვის — თანხა არ ჩამოგეჭრებათ და პაკეტი არ აიქტიურდება ავტომატურად."
                : "ყველა თანხა და პაკეტის დეტალი მოდის სერვერიდან — გადახდა მხოლოდ ბანკის დაცულ გვერდზე გრძელდება."
            }
          />
          <PackageSelectionSteps activeIndex={3} />
        </div>

        <div className="mt-10">
          <CheckoutSummaryCard
            title={serviceName}
            subtitle={duration}
            priceGel={finalPriceGel}
            notice={
              bankDemoMode ? (
                <p className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-center text-sm text-amber-950 dark:text-amber-100">
                  ბანკის დემო — ვიზუალური გადახდის სიმულაცია, რეალური BOG ანგარიში არ
                  გამოიყენება.
                </p>
              ) : showCatalogCompare ? (
                <p className="rounded-xl border border-emerald-500/25 bg-emerald-500/8 px-3 py-2 text-center text-xs text-emerald-800 dark:text-emerald-200">
                  კატალოგის ფასი ₾{catalogPriceGel} — შენს ანგარიშზე გამოყენებულია
                  სპეციალური პირობა.
                </p>
              ) : null
            }
          >
            <div className="flex flex-col gap-3">
              <Button
                type="button"
                size="lg"
                className="h-12 w-full rounded-xl text-base shadow-lg shadow-primary/20"
                disabled={checkout.isPending}
                onClick={() => checkout.mutate()}
              >
                {checkout.isPending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : null}
                {bankDemoMode ? "დემო გადახდის გაგრძელება" : "გადახდა ბანკის გვერდზე"}
                <ArrowRight className="size-4" aria-hidden />
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-11 w-full rounded-xl border-border/80"
                nativeButton={false}
                render={<Link href="/packages" />}
              >
                <ArrowLeft className="size-4" aria-hidden />
                პაკეტის შეცვლა
              </Button>
              {checkout.isError ? (
                <p className="text-center text-sm text-destructive">
                  {checkout.error instanceof Error
                    ? checkout.error.message
                    : "გადახდის დაწყება ვერ მოხერხდა"}
                </p>
              ) : null}
            </div>
          </CheckoutSummaryCard>
        </div>

        <PackageCatalogTrustNote />
      </PageFrame>
    </PackagesCatalogShell>
  );
}