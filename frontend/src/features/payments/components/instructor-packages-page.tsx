"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { FlaskConical, Package } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { useGetMe } from "@/features/auth/login/hooks/login";
import {
  fetchBankDemoEligibility,
  fetchPlatformServiceCatalog as fetchDemoCatalog,
} from "@/features/bank-demo/api/bank-demo";
import {
  fetchPaymentOffer,
  fetchPlatformServiceCatalog,
} from "@/features/payments/api/payments";
import {
  displayPackageTitle,
  PackageCatalogSkeleton,
  PackageCatalogTrustNote,
  PackagePlanCard,
  PackageSelectionBar,
  PackageSelectionSteps,
  PackagesCatalogShell,
} from "@/features/payments/components/package-plan-catalog-ui";
import {
  PageEyebrow,
  PageFrame,
  PageHeader,
} from "@/features/instructor/components/page-frame";
import { cn } from "@/lib/utils";

const SELECTED_PACKAGE_KEY = "instructor.selectedPackageSlug";

function pickFeaturedSlug(
  items: { slug: string; priceGel: number; sortOrder: number }[],
) {
  const featured = items.find((item) => item.slug.includes("featured"));
  if (featured) return featured.slug;
  if (items.length === 0) return null;
  const sorted = [...items].sort((a, b) => {
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    return b.priceGel - a.priceGel;
  });
  return sorted[0]?.slug ?? null;
}

export function InstructorPackagesPage() {
  const router = useRouter();
  const { data: me, isLoading: meLoading } = useGetMe();
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);

  const demo = useQuery({
    queryKey: ["bank-demo", "eligibility"],
    queryFn: fetchBankDemoEligibility,
    enabled: Boolean(me?.role === "INSTRUCTOR"),
  });

  const bankDemoMode = demo.data?.eligible === true;

  const catalog = useQuery({
    queryKey: ["platform-services", "catalog", bankDemoMode ? "demo" : "live"],
    queryFn: bankDemoMode ? fetchDemoCatalog : fetchPlatformServiceCatalog,
    enabled: Boolean(me?.role === "INSTRUCTOR"),
  });

  const continueToCheckout = useMutation({
    mutationFn: async (slug: string) => {
      const offer = await fetchPaymentOffer(slug);
      return { slug, offer };
    },
    onSuccess: ({ slug }) => {
      sessionStorage.setItem(SELECTED_PACKAGE_KEY, slug);
      router.push(`/checkout?slug=${encodeURIComponent(slug)}`);
    },
  });

  const items = useMemo(() => catalog.data ?? [], [catalog.data]);
  const featuredSlug = useMemo(() => pickFeaturedSlug(items), [items]);

  const selectedItem = items.find((item) => item.slug === selectedSlug) ?? null;

  if (meLoading || demo.isLoading) {
    return (
      <PackagesCatalogShell>
        <PageFrame ambient={false}>
          <PackageCatalogSkeleton />
        </PageFrame>
      </PackagesCatalogShell>
    );
  }

  if (me?.role !== "INSTRUCTOR") {
    return (
      <PackagesCatalogShell>
        <PageFrame ambient={false}>
          <p className="py-16 text-center text-sm text-destructive">
            პაკეტების არჩევა მხოლოდ ინსტრუქტორის ანგარიშისთვისაა.
          </p>
        </PageFrame>
      </PackagesCatalogShell>
    );
  }

  return (
    <PackagesCatalogShell>
      <PageFrame ambient={false}>
        <div className="mx-auto max-w-3xl text-center">
          <PageHeader
            className="flex-col items-center text-center sm:items-center"
            eyebrow={
              <PageEyebrow
                icon={
                  bankDemoMode ? (
                    <FlaskConical className="size-3.5" />
                  ) : (
                    <Package className="size-3.5" />
                  )
                }
              >
                {bankDemoMode ? "ბანკის დემო" : "პაკეტები"}
              </PageEyebrow>
            }
            title="აირჩიეთ პაკეტი"
            description={
              bankDemoMode
                ? "სატესტო გადახდა ბანკის პარტნიორის ჩვენებისთვის — იგივე ნაბიჯები, რეალური თანხა არ ჩამოგეჭრებათ."
                : "რეგისტრაცია უფასოა. პლატფორმის გამოსაყენებლად აირჩიეთ ერთი პაკეტი და დაასრულეთ გადახდა ბანკის დაცულ გვერდზე."
            }
          />
          <PackageSelectionSteps activeIndex={1} />
        </div>

        <div className="mt-10">
          {catalog.isLoading ? (
            <PackageCatalogSkeleton />
          ) : items.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border/80 bg-surface-container/40 py-16 text-center text-sm text-muted-foreground">
              აქტიური პაკეტები ჯერ არ არის. მოგვიანებით სცადეთ ან დაუკავშირდით
              მხარდაჭერას.
            </p>
          ) : (
            <ul
              className={cn(
                "grid list-none gap-4 p-0 sm:grid-cols-2",
                items.length >= 3 && "lg:grid-cols-3",
              )}
            >
              {items.map((item) => (
                <li key={item.id} className="min-h-[17rem]">
                  <PackagePlanCard
                    item={item}
                    selected={selectedSlug === item.slug}
                    featured={item.slug === featuredSlug}
                    busy={
                      continueToCheckout.isPending &&
                      continueToCheckout.variables === item.slug
                    }
                    onSelect={() => setSelectedSlug(item.slug)}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>

        <PackageSelectionBar
          selectedName={
            selectedItem ? displayPackageTitle(selectedItem) : null
          }
          selectedPriceGel={selectedItem?.priceGel ?? null}
          busy={continueToCheckout.isPending}
          onContinue={() => {
            if (selectedSlug) continueToCheckout.mutate(selectedSlug);
          }}
        />

        {continueToCheckout.isError ? (
          <p className="mt-4 text-center text-sm text-destructive">
            {continueToCheckout.error instanceof Error
              ? continueToCheckout.error.message
              : "შეცდომა მოხდა"}
          </p>
        ) : null}

        <PackageCatalogTrustNote />
      </PageFrame>
    </PackagesCatalogShell>
  );
}

export { SELECTED_PACKAGE_KEY };