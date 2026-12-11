"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { AlertCircle, ArrowLeft, Home, Package } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo } from "react";
import { toast } from "sonner";

import { useGetMe } from "@/features/auth/login/hooks/login";
import {
  isExpiredPackageInstructor,
  PACKAGE_EXPIRED_QUERY,
} from "@/lib/instructor-package-access";
import { fetchPlatformServiceCatalog } from "@/features/payments/api/payments";
import {
  PackageCatalogSkeleton,
  PackageCatalogTrustNote,
  PackagePlanCard,
  PackageSelectionSteps,
  PackagesCatalogShell,
} from "@/features/payments/components/package-plan-catalog-ui";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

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

function PackagesPageHeader({ itemsCount }: { itemsCount: number }) {
  return (
    <div className="mx-auto max-w-4xl text-center lg:max-w-3xl">
      <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/12 px-4 py-1.5 text-xs font-semibold text-primary shadow-sm shadow-primary/10">
        <Package className="size-3.5" aria-hidden />
        ინსტრუქტორის პაკეტები
      </span>

      <h1 className="mt-5 text-balance text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl lg:text-[2.65rem] lg:leading-tight">
        აირჩიეთ პაკეტი
      </h1>
      <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
        შედარება ერთ გვერდზე — სრული აღწერა ბარათზე. დააჭირე{" "}
        <span className="font-semibold text-foreground">არჩევა და გადახდა</span>
        , შემდეგ გადახვალ ბანკის დაცულ გვერდზე.
      </p>

      {itemsCount > 0 ? (
        <p className="mt-3 text-sm font-medium text-primary/90">
          {itemsCount} აქტიური პაკეტი კატალოგში
        </p>
      ) : null}
    </div>
  );
}

function catalogGridClass(count: number) {
  if (count <= 1) {
    return "mx-auto w-full max-w-md";
  }
  if (count === 2) {
    return "mx-auto w-full max-w-5xl grid-cols-1 md:grid-cols-2";
  }
  return "mx-auto w-full max-w-7xl grid-cols-1 items-stretch md:grid-cols-2 xl:grid-cols-3";
}

export function InstructorPackagesPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: me, isLoading: meLoading } = useGetMe();

  const catalog = useQuery({
    queryKey: ["platform-services", "catalog"],
    queryFn: fetchPlatformServiceCatalog,
    enabled: Boolean(me?.role === "INSTRUCTOR"),
  });

  const items = useMemo(() => catalog.data ?? [], [catalog.data]);
  const featuredSlug = useMemo(() => pickFeaturedSlug(items), [items]);
  const displayItems = useMemo(() => {
    if (!featuredSlug) {
      return [...items].sort((a, b) => a.sortOrder - b.sortOrder);
    }
    return [...items].sort((a, b) => {
      if (a.slug === featuredSlug) return -1;
      if (b.slug === featuredSlug) return 1;
      if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
      return b.priceGel - a.priceGel;
    });
  }, [featuredSlug, items]);
  const pendingAccess = me?.role === "INSTRUCTOR" && me.accessStatus === "PENDING";
  const onFreePackage = Boolean(me?.instructorOnFreePackage);
  const expiredPackage =
    Boolean(me && isExpiredPackageInstructor(me)) ||
    searchParams.get("reason") === PACKAGE_EXPIRED_QUERY;

  useEffect(() => {
    if (searchParams.get("reason") !== PACKAGE_EXPIRED_QUERY) return;
    toast.warning("შენი პაკეტის ვადა ამოწურულია. გასაგრძელებლად აირჩიე პაკეტი და გადაიხადე.", {
      id: "package-expired",
    });
  }, [searchParams]);

  const goToCheckout = (slug: string) => {
    if (onFreePackage) {
      toast.info(
        "შენ უფასო სერვისით სარგებლობ — გადახდა საჭირო არ არის",
        { id: "free-package-checkout" },
      );
      return;
    }
    router.push(`/checkout?slug=${encodeURIComponent(slug)}`);
  };

  if (meLoading) {
    return (
      <PackagesCatalogShell>
        <PackageCatalogSkeleton />
      </PackagesCatalogShell>
    );
  }

  if (me?.role !== "INSTRUCTOR") {
    return (
      <PackagesCatalogShell>
        <p className="py-16 text-center text-sm text-destructive">
          პაკეტების არჩევა მხოლოდ ინსტრუქტორის ანგარიშისთვისაა.
        </p>
      </PackagesCatalogShell>
    );
  }

  return (
    <PackagesCatalogShell>
      <PackagesPageHeader itemsCount={displayItems.length} />

      <PackageSelectionSteps activeIndex={1} />

      {onFreePackage ? (
        <div className="mx-auto mt-8 max-w-5xl rounded-2xl border border-emerald-500/40 bg-linear-to-r from-emerald-500/14 to-sky-500/8 px-5 py-4 shadow-sm sm:px-6">
          <div className="flex items-start gap-3 text-left">
            <AlertCircle
              className="mt-0.5 size-5 shrink-0 text-emerald-700 dark:text-emerald-300"
              aria-hidden
            />
            <p className="text-sm leading-relaxed text-foreground sm:text-base">
              <span className="font-bold text-emerald-900 dark:text-emerald-200">
                უფასო პაკეტით სარგებლობ.
              </span>{" "}
              ამ პერიოდში გადახდა საჭირო არ არის — პაკეტის ყიდვა დროებით
              გამორთულია.
            </p>
          </div>
        </div>
      ) : null}

      {expiredPackage && !onFreePackage ? (
        <div className="mx-auto mt-8 max-w-5xl rounded-2xl border border-amber-500/40 bg-linear-to-r from-amber-500/14 to-amber-500/6 px-5 py-4 shadow-sm sm:px-6">
          <div className="flex items-start gap-3 text-left">
            <AlertCircle
              className="mt-0.5 size-5 shrink-0 text-amber-700 dark:text-amber-300"
              aria-hidden
            />
            <p className="text-sm leading-relaxed text-foreground sm:text-base">
              <span className="font-bold text-amber-900 dark:text-amber-200">
                პაკეტის ვადა ამოიწურა.
              </span>{" "}
              სერვისის გასაგრძელებლად აირჩიე პაკეტი და დაასრულე გადახდა. ავტომატური
              განახლების გარეშეც შეგიძლია ხელახლა შეძენა.
            </p>
          </div>
        </div>
      ) : null}

      {pendingAccess && !expiredPackage && !onFreePackage ? (
        <div className="mx-auto mt-8 max-w-5xl rounded-2xl border border-primary/30 bg-linear-to-r from-primary/12 to-sky-500/8 px-5 py-4 shadow-sm sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3 text-left">
              <AlertCircle
                className="mt-0.5 size-5 shrink-0 text-primary"
                aria-hidden
              />
              <p className="text-sm leading-relaxed text-foreground sm:text-base">
                <span className="font-bold text-primary">
                  სავალდებულო ნაბიჯი:
                </span>{" "}
                ინსტრუქტორის სივრცის გასახსნელად უნდა შეიძინო პაკეტი და დაასრულო
                გადახდა.
              </p>
            </div>
            <Button
              render={<Link href="/pending" />}
              nativeButton={false}
              variant="outline"
              className="shrink-0 border-primary/30 bg-background/80"
            >
              <ArrowLeft className="size-4" aria-hidden />
              ინსტრუქცია
            </Button>
          </div>
        </div>
      ) : null}

      <div className="mt-12 lg:mt-14">
        {catalog.isLoading ? (
          <PackageCatalogSkeleton />
        ) : displayItems.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border/80 bg-surface-container/40 py-16 text-center text-sm text-muted-foreground">
            აქტიური პაკეტები ჯერ არ არის. მოგვიანებით სცადეთ ან დაუკავშირდით
            მხარდაჭერას.
          </p>
        ) : (
          <ul
            className={cn(
              "grid list-none gap-6 p-0 md:gap-8",
              catalogGridClass(displayItems.length),
            )}
          >
            {displayItems.map((item) => (
              <li key={item.id} className="flex min-h-0 w-full">
                <PackagePlanCard
                  item={item}
                  selected={false}
                  featured={item.slug === featuredSlug}
                  disabled={onFreePackage}
                  onSelect={() => {
                    if (onFreePackage) return;
                    goToCheckout(item.slug);
                  }}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mx-auto mt-10 flex max-w-5xl flex-col items-center justify-between gap-4 border-t border-border/60 pt-8 sm:flex-row">
        <Button
          render={<Link href="/" />}
          nativeButton={false}
          variant="outline"
          className="rounded-xl"
        >
          <Home className="size-4" aria-hidden />
          მთავარ გვერდზე
        </Button>
        {pendingAccess ? (
          <Button
            render={<Link href="/pending" />}
            nativeButton={false}
            variant="ghost"
            className="text-muted-foreground"
          >
            დაბრუნება ინსტრუქციაზე
          </Button>
        ) : null}
      </div>

      <PackageCatalogTrustNote />
    </PackagesCatalogShell>
  );
}