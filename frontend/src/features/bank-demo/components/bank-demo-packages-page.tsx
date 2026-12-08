"use client";

import { useQuery } from "@tanstack/react-query";
import { Package } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  fetchBankDemoEligibility,
  fetchPlatformServiceCatalog,
} from "@/features/bank-demo/api/bank-demo";
import type { PlatformServiceCatalogItem } from "@/features/payments/api/payments";
import {
  PackageCartFab,
  PackageCartSheet,
} from "@/features/payments/components/package-cart-sheet";
import {
  PackageCatalogSkeleton,
  PackageCatalogTrustNote,
  PackagePlanCard,
  PackageSelectionSteps,
  PackagesCatalogShell,
} from "@/features/payments/components/package-plan-catalog-ui";
import {
  PageEyebrow,
  PageFrame,
  PageHeader,
} from "@/features/instructor/components/page-frame";

export function BankDemoPackagesPage() {
  const router = useRouter();
  const [cartItem, setCartItem] = useState<PlatformServiceCatalogItem | null>(
    null,
  );
  const [cartOpen, setCartOpen] = useState(false);

  const eligibility = useQuery({
    queryKey: ["bank-demo", "eligibility"],
    queryFn: fetchBankDemoEligibility,
  });

  const catalog = useQuery({
    queryKey: ["platform-services", "catalog"],
    queryFn: fetchPlatformServiceCatalog,
    enabled: eligibility.data?.eligible === true,
  });

  const items = catalog.data ?? [];

  const addToCart = (item: PlatformServiceCatalogItem) => {
    setCartItem(item);
    setCartOpen(true);
  };

  const goToCheckout = () => {
    if (!cartItem) return;
    router.push(`/checkout?slug=${encodeURIComponent(cartItem.slug)}`);
  };

  const stepIndex: 0 | 1 | 2 | 3 = cartOpen ? 2 : 1;

  if (eligibility.isLoading) {
    return (
      <PackagesCatalogShell>
        <PageFrame ambient={false}>
          <PackageCatalogSkeleton />
        </PageFrame>
      </PackagesCatalogShell>
    );
  }

  if (!eligibility.data?.eligible) {
    return (
      <PackagesCatalogShell>
        <PageFrame ambient={false}>
          <p className="py-16 text-center text-sm text-destructive">
            ამ ანგარიშს არ აქვს ბანკის დემოს წვდომა.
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
              <PageEyebrow icon={<Package className="size-3.5" />}>
                ბანკის დემო
              </PageEyebrow>
            }
            title="პაკეტების კატალოგი"
            description="პაკეტის არჩევა → კალათა (SM) → Checkout → სატესტო გადახდა. რეალური თანხა არ ჩამოგეჭრებათ."
          />
          <PackageSelectionSteps activeIndex={stepIndex} />
        </div>

        <div className="mt-10">
          {catalog.isLoading ? (
            <PackageCatalogSkeleton />
          ) : (
            <ul className="grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => (
                <li key={item.id} className="min-h-[17rem]">
                  <PackagePlanCard
                    item={item}
                    selected={cartItem?.slug === item.slug}
                    onSelect={() => addToCart(item)}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>

        <PackageCatalogTrustNote />
      </PageFrame>

      <PackageCartSheet
        open={cartOpen}
        onOpenChange={setCartOpen}
        item={cartItem}
        demoMode
        onCheckout={goToCheckout}
        onRemove={() => {
          setCartItem(null);
          setCartOpen(false);
        }}
      />

      <PackageCartFab
        itemCount={cartItem ? 1 : 0}
        totalGel={cartItem?.priceGel ?? null}
        onClick={() => setCartOpen(true)}
      />
    </PackagesCatalogShell>
  );
}