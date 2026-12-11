"use client";

import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Receipt } from "lucide-react";
import { useGetMe } from "@/features/auth/login/hooks/login";
import { fetchMyInvoices } from "@/features/payments/api/payments";
import { InvoiceCard } from "@/features/payments/components/invoice-card";
import { InvoicesPagination } from "@/features/payments/components/invoices-pagination";
import {
  PageEyebrow,
  PageFrame,
  PageHeader,
} from "@/features/instructor/components/page-frame";
import { PackagesCatalogShell } from "@/features/payments/components/package-plan-catalog-ui";
import { usePaymentInvoicesPagination } from "@/features/payments/hooks/use-payment-invoices-pagination";
import { useGetProfile } from "@/features/profile/hooks/profile";
import { downloadInvoiceHtml } from "@/features/payments/lib/invoice-download";

export function InstructorInvoicesPage() {
  const { data: me, isLoading: meLoading } = useGetMe();
  const canLoad = me?.role === "INSTRUCTOR" || me?.role === "ADMIN";
  const { data: profile, isLoading: profileLoading } = useGetProfile({
    enabled: canLoad,
  });
  const { page, pageSize, setPage, setPageSize } =
    usePaymentInvoicesPagination("me");

  const invoices = useQuery({
    queryKey: ["payments", "invoices", "me", page, pageSize],
    queryFn: () => fetchMyInvoices({ page, pageSize }),
    enabled: canLoad,
  });

  const total = invoices.data?.total ?? 0;
  const totalPages = invoices.data?.totalPages ?? 0;
  const safePage =
    totalPages > 0 ? Math.min(page, totalPages) : page;

  useEffect(() => {
    if (!invoices.data) return;
    if (invoices.data.totalPages > 0 && page > invoices.data.totalPages) {
      void setPage(invoices.data.totalPages);
    }
  }, [invoices.data, page, setPage]);

  if (meLoading || profileLoading || invoices.isLoading) {
    return (
      <PackagesCatalogShell>
        <PageFrame ambient={false}>
          <div className="mx-auto grid w-full max-w-6xl gap-4 sm:grid-cols-2">
            <div className="h-80 animate-pulse rounded-[1.75rem] bg-muted/50" />
            <div className="h-80 animate-pulse rounded-[1.75rem] bg-muted/50 sm:block" />
          </div>
        </PageFrame>
      </PackagesCatalogShell>
    );
  }

  if (me?.role !== "INSTRUCTOR" && me?.role !== "ADMIN") {
    return (
      <PackagesCatalogShell>
        <PageFrame ambient={false}>
          <p className="py-16 text-center text-sm text-destructive">
            ინვოისები მხოლოდ ინსტრუქტორის ანგარიშისთვისაა.
          </p>
        </PageFrame>
      </PackagesCatalogShell>
    );
  }

  const items = invoices.data?.items ?? [];
  const payer = {
    fullName: me.fullName,
    email: me.email,
    avatarUrl: profile?.avatarUrl ?? null,
  };

  return (
    <PackagesCatalogShell>
      <PageFrame ambient={false}>
        <div className="mx-auto w-full max-w-6xl">
          <PageHeader
            eyebrow={
              <PageEyebrow icon={<Receipt className="size-3.5" />}>
                გადახდები
              </PageEyebrow>
            }
            title="ინვოისები"
            description="თითოეული გადახდა ცალკე ბარათზე — ვინ გადაიხადა, რომელი პაკეტი, თანხა და ინვოისის ნომერი."
          />
        </div>

        {invoices.isError ? (
          <p className="mx-auto mt-8 max-w-6xl text-center text-sm text-destructive">
            ინვოისები ვერ ჩაიტვირთა.
          </p>
        ) : total === 0 ? (
          <p className="mx-auto mt-8 max-w-6xl text-center text-sm text-muted-foreground">
            გადახდილი ინვოისი ჯერ არ არის.
          </p>
        ) : (
          <div className="mx-auto mt-6 w-full max-w-6xl space-y-5">
            <ul className="grid list-none grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:gap-6">
              {items.map((invoice) => (
                <li key={invoice.id}>
                  <InvoiceCard
                    invoice={invoice}
                    payer={payer}
                    onDownload={() =>
                      downloadInvoiceHtml(invoice, {
                        name: payer.fullName,
                        email: payer.email,
                      })
                    }
                  />
                </li>
              ))}
            </ul>
          <InvoicesPagination
            page={safePage}
            totalPages={totalPages}
            total={total}
            pageSize={pageSize}
            pageSizeOptions={[6, 12, 24]}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
          </div>
        )}
      </PageFrame>
    </PackagesCatalogShell>
  );
}