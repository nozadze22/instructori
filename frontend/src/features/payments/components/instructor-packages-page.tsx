"use client";

import { useQuery } from "@tanstack/react-query";
import { FlaskConical, Package } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { useGetMe } from "@/features/auth/login/hooks/login";
import {
  fetchBankDemoEligibility,
  fetchPlatformServiceCatalog as fetchDemoCatalog,
} from "@/features/bank-demo/api/bank-demo";
import type { PlatformServiceCatalogItem } from "@/features/payments/api/payments";
import { fetchPlatformServiceCatalog } from "@/features/payments/api/payments";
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
  const [cartItem, setCartItem] = useState<PlatformServiceCatalogItem | null>(
    null,
  );
  const [cartOpen, setCartOpen] = useState(false);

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

  const items = useMemo(() => catalog.data ?? [], [catalog.data]);
  const featuredSlug = useMemo(() => pickFeaturedSlug(items), [items]);

  const addToCart = (item: PlatformServiceCatalogItem) => {
    setCartItem(item);
    sessionStorage.setItem(SELECTED_PACKAGE_KEY, item.slug);
    setCartOpen(true);
  };

  const goToCheckout = () => {
    if (!cartItem) return;
    router.push(`/checkout?slug=${encodeURIComponent(cartItem.slug)}`);
  };

  const stepIndex: 0 | 1 | 2 | 3 = cartOpen ? 2 : 1;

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
                ? "აირჩიეთ პაკეტი → კალათა იხსნება ავტომატურად → Checkout → ბანკის გადახდა (დემო, თანხა არ ჩამოგეჭრებათ)."
                : "დაამატეთ პაკეტი კალათაში, დაადასტურეთ checkout-ზე და გადახვიდეთ ბანკის დაცულ გვერდზე."
            }
          />
          <PackageSelectionSteps activeIndex={stepIndex} />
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
                    selected={cartItem?.slug === item.slug}
                    featured={item.slug === featuredSlug}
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
        demoMode={bankDemoMode}
        onCheckout={goToCheckout}
        onRemove={() => {
          setCartItem(null);
          sessionStorage.removeItem(SELECTED_PACKAGE_KEY);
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

export { SELECTED_PACKAGE_KEY };