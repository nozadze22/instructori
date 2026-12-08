"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { Loader2, Package } from "lucide-react";
import { useRouter } from "next/navigation";

import {
  createBankDemoSession,
  fetchBankDemoEligibility,
  fetchPlatformServiceCatalog,
} from "@/features/bank-demo/api/bank-demo";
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

  const eligibility = useQuery({
    queryKey: ["bank-demo", "eligibility"],
    queryFn: fetchBankDemoEligibility,
  });

  const catalog = useQuery({
    queryKey: ["platform-services", "catalog"],
    queryFn: fetchPlatformServiceCatalog,
    enabled: eligibility.data?.eligible === true,
  });

  const startDemo = useMutation({
    mutationFn: (serviceSlug: string) => createBankDemoSession(serviceSlug),
    onSuccess: (data) => {
      router.push(data.checkoutPath);
    },
  });

  const items = catalog.data ?? [];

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
                დემო
              </PageEyebrow>
            }
            title="პაკეტების კატალოგი"
            description="აირჩიეთ ზუსტად ერთი პაკეტი დემო გადახდისთვის. რეალური თანხა არ ჩამოგეჭრებათ."
          />
          <PackageSelectionSteps activeIndex={1} />
        </div>

        <div className="mt-10">
          {catalog.isLoading ? (
            <PackageCatalogSkeleton />
          ) : (
            <ul className="grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => {
                const busy =
                  startDemo.isPending && startDemo.variables === item.slug;

                return (
                  <li key={item.id} className="min-h-[17rem]">
                    <PackagePlanCard
                      item={item}
                      selected={false}
                      disabled={startDemo.isPending}
                      busy={busy}
                      selectLabel={
                        busy ? (
                          <>
                            <Loader2
                              className="size-4 animate-spin"
                              aria-hidden
                            />
                            იწყება...
                          </>
                        ) : (
                          "დემოს დაწყება"
                        )
                      }
                      onSelect={() => startDemo.mutate(item.slug)}
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {startDemo.isError ? (
          <p className="mt-4 text-center text-sm text-destructive">
            {startDemo.error instanceof Error
              ? startDemo.error.message
              : "დემო სესიის დაწყება ვერ მოხერხდა"}
          </p>
        ) : null}

        <PackageCatalogTrustNote />
      </PageFrame>
    </PackagesCatalogShell>
  );
}