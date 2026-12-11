"use client";

import Link from "next/link";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CreditCard,
  FileCheck,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";

import { toastApiError } from "@/lib/toast-api";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useGetMe } from "@/features/auth/login/hooks/login";
import {
  fetchPaymentOffer,
  fetchPlatformServiceCatalog,
  startCheckout,
} from "@/features/payments/api/payments";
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
  PackageCatalogTrustNote,
  packagePurchaseButtonClassName,
  PackageSelectionSteps,
  PackagesCatalogShell,
} from "@/features/payments/components/package-plan-catalog-ui";
import { cn } from "@/lib/utils";

const FREE_PACKAGE_TOAST =
  "შენ უფასო სერვისით სარგებლობ — გადახდა საჭირო არ არის";

export function InstructorCheckoutPage() {
  const searchParams = useSearchParams();
  const serviceSlug = searchParams.get("slug")?.trim() ?? "";
  const { data: me, isLoading: isMeLoading } = useGetMe();
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [saveCard, setSaveCard] = useState(true);

  const canLoadCheckout = Boolean(serviceSlug && me?.role === "INSTRUCTOR");

  const offer = useQuery({
    queryKey: ["payments", "offer", serviceSlug],
    queryFn: () => fetchPaymentOffer(serviceSlug),
    enabled: canLoadCheckout,
  });

  const catalog = useQuery({
    queryKey: ["platform-services", "catalog"],
    queryFn: fetchPlatformServiceCatalog,
    enabled: canLoadCheckout,
  });

  const catalogItem = useMemo(
    () => catalog.data?.find((item) => item.slug === serviceSlug) ?? null,
    [catalog.data, serviceSlug],
  );

  const onFreePackage = useMemo(() => {
    const data = offer.data;
    if (!data) {
      return Boolean(me?.instructorOnFreePackage);
    }
    return (
      Boolean(me?.instructorOnFreePackage) ||
      Boolean(data.onFreePackage) ||
      data.purchaseBlockedReason === "FREE_PACKAGE" ||
      // Free entitlement zeroes payable price (legacy / without new flags).
      data.finalPriceGel <= 0
    );
  }, [me?.instructorOnFreePackage, offer.data]);

  useEffect(() => {
    if (!onFreePackage || !offer.data) return;
    toast.info(FREE_PACKAGE_TOAST, { id: "free-package-checkout" });
  }, [onFreePackage, offer.data]);

  const checkout = useMutation({
    mutationFn: () => {
      if (onFreePackage) {
        toast.info(FREE_PACKAGE_TOAST, { id: "free-package-checkout" });
        return Promise.reject(new Error(FREE_PACKAGE_TOAST));
      }
      return startCheckout(serviceSlug, {
        saveCardForSubscription: saveCard,
      });
    },
    onSuccess: (data) => {
      // Mock (dev) returns /payment/success; BOG returns the bank URL.
      window.location.assign(data.redirectUrl);
    },
    onError: (error) => {
      const message =
        error instanceof Error ? error.message : FREE_PACKAGE_TOAST;
      if (
        onFreePackage ||
        /უფასო/i.test(message) ||
        /free package/i.test(message)
      ) {
        toast.info(FREE_PACKAGE_TOAST, { id: "free-package-checkout" });
        return;
      }
      toastApiError(error, "გადახდის დაწყება ვერ მოხერხდა. სცადე ხელახლა.");
    },
  });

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

  // Refresh: wait for session before treating empty offer as an error.
  if (
    isMeLoading ||
    (canLoadCheckout &&
      (offer.isLoading ||
        catalog.isLoading ||
        (offer.isFetching && !offer.data) ||
        (catalog.isFetching && !catalog.data)))
  ) {
    return (
      <PackagesCatalogShell>
        <PageFrame ambient={false}>
          <CheckoutSummarySkeleton />
        </PageFrame>
      </PackagesCatalogShell>
    );
  }

  if (!canLoadCheckout) {
    return (
      <PackagesCatalogShell>
        <PageFrame ambient={false}>
          <CheckoutEmptyState
            message="გადახდის გვერდი მხოლოდ ინსტრუქტორის ანგარიშით არის ხელმისაწვდომი."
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

  const {
    serviceName,
    serviceSlug: offerSlug,
    description: offerDescription,
    durationDays,
    finalPriceGel,
    catalogPriceGel,
  } = offer.data;

  const description =
    catalogItem?.description?.trim() ||
    offerDescription?.trim() ||
    null;
  const duration = formatPackageDuration(
    catalogItem?.durationDays ?? durationDays,
  );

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
            description="გადაამოწმე პაკეტის დეტალები და ფასი — შემდეგ გადახდა გრძელდება ბანკის დაცულ გვერდზე."
          />
          <PackageSelectionSteps activeIndex={2} />
        </div>

        {onFreePackage ? (
          <div className="mx-auto mt-8 max-w-3xl rounded-2xl border border-emerald-500/40 bg-linear-to-r from-emerald-500/14 to-sky-500/8 px-5 py-4 text-left shadow-sm">
            <div className="flex items-start gap-3">
              <AlertCircle
                className="mt-0.5 size-5 shrink-0 text-emerald-700 dark:text-emerald-300"
                aria-hidden
              />
              <div className="space-y-3">
                <p className="text-sm leading-relaxed text-foreground sm:text-base">
                  <span className="font-bold text-emerald-900 dark:text-emerald-200">
                    უფასო პაკეტით უკვე სარგებლობ.
                  </span>{" "}
                  გადახდა ამ პერიოდში საჭირო არ არის.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-xl"
                  nativeButton={false}
                  render={<Link href="/packages" />}
                >
                  <ArrowLeft className="size-4" aria-hidden />
                  პაკეტებზე დაბრუნება
                </Button>
              </div>
            </div>
          </div>
        ) : null}

        <div className="mt-10">
          <CheckoutSummaryCard
            title={catalogItem?.name ?? serviceName}
            serviceSlug={offerSlug}
            description={description}
            durationLabel={duration}
            priceGel={finalPriceGel}
            catalogPriceGel={catalogPriceGel}
          >
            {onFreePackage ? (
              <p className="text-center text-sm text-muted-foreground">
                ყიდვა დროებით გამორთულია უფასო წვდომის გამო.
              </p>
            ) : (
              <div className="space-y-3 text-left">
                <p className="text-center text-[11px] font-bold tracking-[0.12em] text-muted-foreground uppercase">
                  გადახდამდე მონიშნე
                </p>

                <label
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-2xl border-2 px-4 py-3.5 shadow-sm transition-colors",
                    saveCard
                      ? "border-primary/45 bg-primary/8"
                      : "border-border/80 bg-card hover:border-primary/30",
                  )}
                >
                  <Checkbox
                    checked={saveCard}
                    onCheckedChange={(v) => setSaveCard(v === true)}
                    className="mt-0.5 size-5 border-2 data-checked:border-primary data-checked:bg-primary"
                  />
                  <span className="min-w-0 space-y-1">
                    <span className="flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground">
                      <RefreshCw
                        className="size-4 shrink-0 text-primary"
                        aria-hidden
                      />
                      ავტომატური განახლება
                      <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-muted-foreground uppercase">
                        სურვილისამებრ
                      </span>
                    </span>
                    <span className="block text-sm leading-snug text-muted-foreground">
                      ბარათი შეინახოს გადახდის სისტემაში ავტომატური განახლებისთვის.
                      პერიოდის ბოლოს ჩამოიჭრება{" "}
                      <strong className="text-foreground">
                        ₾{finalPriceGel}
                      </strong>
                      {durationDays != null
                        ? ` ყოველ ${durationDays} დღეში`
                        : ""}
                      . გაუქმება — „ჩემი პაკეტი“.
                    </span>
                  </span>
                </label>

                <label
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-2xl border-2 px-4 py-3.5 shadow-sm transition-colors",
                    acceptTerms
                      ? "border-emerald-500/50 bg-emerald-500/10"
                      : "border-amber-500/60 bg-amber-500/12 ring-2 ring-amber-500/25",
                  )}
                >
                  <Checkbox
                    checked={acceptTerms}
                    onCheckedChange={(v) => setAcceptTerms(v === true)}
                    className={cn(
                      "mt-0.5 size-5 border-2 data-checked:border-emerald-600 data-checked:bg-emerald-600",
                      !acceptTerms && "border-amber-600/80 bg-background",
                    )}
                  />
                  <span className="min-w-0 space-y-1">
                    <span className="flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground">
                      <FileCheck
                        className={cn(
                          "size-4 shrink-0",
                          acceptTerms ? "text-emerald-600" : "text-amber-700",
                        )}
                        aria-hidden
                      />
                      {acceptTerms
                        ? "პირობებზე თანხმობა მოცემულია"
                        : "სავალდებულო: პირობებზე თანხმობა"}
                      {!acceptTerms ? (
                        <span className="rounded-md bg-amber-600 px-1.5 py-0.5 text-[10px] font-bold text-white uppercase">
                          მონიშნე აქ
                        </span>
                      ) : null}
                    </span>
                    <span className="block text-sm leading-snug text-muted-foreground">
                      ვეთანხმები{" "}
                      <Link
                        href="/terms"
                        className="font-semibold text-primary underline-offset-4 hover:underline"
                        target="_blank"
                      >
                        მომსახურების პირობებს
                      </Link>{" "}
                      და{" "}
                      <Link
                        href="/refund"
                        className="font-semibold text-primary underline-offset-4 hover:underline"
                        target="_blank"
                      >
                        თანხის დაბრუნების პოლიტიკას
                      </Link>
                      .
                    </span>
                  </span>
                </label>

                <Button
                  type="button"
                  size="lg"
                  className={cn(
                    "h-12 w-full sm:h-14 sm:text-lg",
                    packagePurchaseButtonClassName,
                  )}
                  disabled={checkout.isPending || !acceptTerms}
                  onClick={() => checkout.mutate()}
                >
                  {checkout.isPending ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden />
                  ) : (
                    <CreditCard className="size-5 text-white" aria-hidden />
                  )}
                  გადახდა ბანკის გვერდზე · ₾{finalPriceGel}
                  <ArrowRight className="size-4" aria-hidden />
                </Button>
                <Button
                  type="button"
                  size="lg"
                  className="h-12 w-full rounded-xl border border-emerald-600/30 bg-emerald-600 text-base font-semibold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-600/90 sm:h-14 sm:text-lg"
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
            )}
          </CheckoutSummaryCard>
        </div>

        <PackageCatalogTrustNote />
      </PageFrame>
    </PackagesCatalogShell>
  );
}
