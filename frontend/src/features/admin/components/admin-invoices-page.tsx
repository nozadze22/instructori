"use client";

import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowUp,
  CalendarRange,
  ChevronDown,
  FileDown,
  Receipt,
  Search,
  SlidersHorizontal,
  UserRound,
  Wallet,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useAdminInvoicesQuery } from "@/features/admin/hooks/use-admin-invoices-query";
import {
  fetchAdminInvoices,
  fetchInvoiceInstructorOptions,
} from "@/features/payments/api/payments";
import { InvoiceCard } from "@/features/payments/components/invoice-card";
import { InvoicesPagination } from "@/features/payments/components/invoices-pagination";
import {
  INVOICES_PAGE_SIZE_OPTIONS,
  usePaymentInvoicesPagination,
} from "@/features/payments/hooks/use-payment-invoices-pagination";
import {
  downloadInvoiceHtml,
  downloadInvoicesCsv,
} from "@/features/payments/lib/invoice-download";
import {
  PageEyebrow,
  PageFrame,
  PageHeader,
} from "@/features/instructor/components/page-frame";
import { cn } from "@/lib/utils";

const periodOptions = [
  { value: "all", label: "ყველა დრო" },
  { value: "7d", label: "ბოლო 7 დღე" },
  { value: "30d", label: "ბოლო 30 დღე" },
  { value: "older", label: "30+ დღის წინ" },
] as const;

const toolbarButtonClass =
  "h-10 shrink-0 gap-2 rounded-xl border-white/10 bg-surface-lowest/90 px-3 text-sm font-medium shadow-none";

export function AdminInvoicesPage() {
  const { page, pageSize, setPage, resetPage, setPageSize } =
    usePaymentInvoicesPagination("admin");
  const {
    searchInput,
    setSearchInput,
    instructorId,
    setInstructorId,
    period,
    setPeriod,
    amountMinInput,
    setAmountMinInput,
    amountMaxInput,
    setAmountMaxInput,
    clearAmountFilters,
    amountFiltersPending,
    committedAmountMin,
    committedAmountMax,
    sort,
    setSort,
    order,
    setOrder,
    listParams,
    debouncedQ,
  } = useAdminInvoicesQuery(page, pageSize, resetPage);

  const invoices = useQuery({
    queryKey: ["admin", "invoices", listParams],
    queryFn: () => fetchAdminInvoices(listParams),
  });

  const instructorOptions = useQuery({
    queryKey: ["admin", "invoices", "instructor-options"],
    queryFn: () => fetchInvoiceInstructorOptions(),
    staleTime: 60_000,
  });

  const total = invoices.data?.total ?? 0;
  const totalPages = invoices.data?.totalPages ?? 0;
  const safePage = totalPages > 0 ? Math.min(page, totalPages) : page;
  const periodLabel =
    periodOptions.find((item) => item.value === period)?.label ?? "ყველა დრო";
  const amountBounds = invoices.data?.amountBounds;
  const instructorLabel =
    instructorOptions.data?.instructors.find((item) => item.id === instructorId)
      ?.fullName ?? "ყველა ინსტრუქტორი";
  const priceFilterActive =
    Boolean(committedAmountMin.trim()) || Boolean(committedAmountMax.trim());

  useEffect(() => {
    if (!invoices.data) return;
    if (invoices.data.totalPages > 0 && page > invoices.data.totalPages) {
      void setPage(invoices.data.totalPages);
    }
  }, [invoices.data, page, setPage]);

  const items = invoices.data?.items ?? [];
  const hasActiveFilters =
    Boolean(debouncedQ) ||
    Boolean(instructorId) ||
    period !== "all" ||
    Boolean(committedAmountMin.trim()) ||
    Boolean(committedAmountMax.trim());

  function toggleSort() {
    void setOrder(order === "asc" ? "desc" : "asc");
    resetPage();
  }

  function toggleSortField() {
    void setSort(sort === "paidAt" ? "amountGel" : "paidAt");
    resetPage();
  }

  async function exportFilteredCsv() {
    const exportPage = await fetchAdminInvoices({
      ...listParams,
      page: 1,
      pageSize: 50,
    });
    downloadInvoicesCsv(exportPage.items, { includeInstructor: true });
  }

  function clearFilters() {
    setSearchInput("");
    setInstructorId("");
    setPeriod("all");
    clearAmountFilters();
    void setSort("paidAt");
    void setOrder("desc");
    resetPage();
  }

  return (
    <PageFrame ambient={false}>
      <PageHeader
        eyebrow={
          <PageEyebrow icon={<Receipt className="size-3.5" />}>
            გადახდები
          </PageEyebrow>
        }
        title="ინვოისები"
        description="ყველა წარმატებული გადახდა — ინსტრუქტორით, დროით და თანხით ფილტრაცია backend-იდან."
        actions={
          items.length > 0 ? (
            <Button
              type="button"
              variant="outline"
              className="rounded-xl"
              onClick={() => void exportFilteredCsv()}
            >
              <FileDown className="size-4" aria-hidden />
              CSV (ფილტრი)
            </Button>
          ) : undefined
        }
      />

      <div className="mt-6 overflow-hidden rounded-2xl border border-white/10 bg-surface-lowest/50 shadow-[0_8px_30px_-20px_rgba(15,23,42,0.35)]">
        <div className="grid gap-3 p-4 sm:p-5 lg:grid-cols-2">
          <InputGroup className="h-11 w-full rounded-xl border-white/10 bg-surface-lowest/90 shadow-none transition-shadow focus-within:border-primary/50 focus-within:shadow-[0_0_18px_rgb(173_198_255/10%)]">
            <InputGroupAddon>
              <Search className="size-4" />
            </InputGroupAddon>
            <InputGroupInput
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="ინსტრუქტორის სახელი ან ელფოსტა..."
              className="h-full"
              aria-busy={invoices.isFetching}
            />
          </InputGroup>

          <Popover>
            <PopoverTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  className={cn(
                    "h-11 w-full justify-between gap-2 px-3 font-normal",
                    instructorId && "border-primary/35 bg-primary/5",
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <UserRound className="size-4 shrink-0 text-muted-foreground" />
                    <span className="truncate text-sm font-medium">
                      {instructorOptions.isLoading
                        ? "ინსტრუქტორები..."
                        : instructorLabel}
                    </span>
                  </span>
                  <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
                </Button>
              }
            />
            <PopoverContent
              className="w-[min(100vw-2rem,22rem)] p-2"
              align="end"
            >
              <div className="max-h-64 space-y-1 overflow-y-auto">
                <Button
                  type="button"
                  variant={!instructorId ? "secondary" : "ghost"}
                  className="h-9 w-full justify-start rounded-lg text-sm"
                  onClick={() => setInstructorId("")}
                >
                  ყველა ინსტრუქტორი
                </Button>
                {(instructorOptions.data?.instructors ?? []).map(
                  (instructor) => (
                    <Button
                      key={instructor.id}
                      type="button"
                      variant={
                        instructorId === instructor.id ? "secondary" : "ghost"
                      }
                      className="h-9 w-full justify-start rounded-lg text-sm"
                      onClick={() => setInstructorId(instructor.id)}
                    >
                      <span className="truncate">{instructor.fullName}</span>
                    </Button>
                  ),
                )}
              </div>
            </PopoverContent>
          </Popover>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-white/8 px-4 py-3 sm:px-5">
          <Popover>
            <PopoverTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  className={cn(
                    toolbarButtonClass,
                    period !== "all" && "border-primary/35 bg-primary/5",
                  )}
                >
                  <CalendarRange className="size-4 shrink-0" />
                  <span className="max-w-[9rem] truncate sm:max-w-none">
                    {periodLabel}
                  </span>
                </Button>
              }
            />
            <PopoverContent className="w-56 p-2" align="start">
              <div className="flex flex-col gap-1">
                {periodOptions.map((item) => (
                  <Button
                    key={item.value}
                    type="button"
                    variant={period === item.value ? "secondary" : "ghost"}
                    className="h-9 justify-start rounded-lg text-sm"
                    onClick={() => setPeriod(item.value)}
                  >
                    {item.label}
                  </Button>
                ))}
              </div>
            </PopoverContent>
          </Popover>

          <Popover>
            <PopoverTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  className={cn(
                    toolbarButtonClass,
                    priceFilterActive && "border-primary/35 bg-primary/5",
                  )}
                >
                  <Wallet className="size-4 shrink-0" />
                  ფასი (₾)
                </Button>
              }
            />
            <PopoverContent className="w-64 space-y-3 p-3" align="start">
              <p className="text-xs text-muted-foreground">
                დიაპაზონი სისტემაში: ₾{amountBounds?.min ?? "—"} – ₾
                {amountBounds?.max ?? "—"}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">
                    მინ.
                  </label>
                  <Input
                    inputMode="numeric"
                    value={amountMinInput}
                    onChange={(event) => setAmountMinInput(event.target.value)}
                    placeholder="0"
                    className="h-9 rounded-lg"
                    aria-busy={amountFiltersPending}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">
                    მაქს.
                  </label>
                  <Input
                    inputMode="numeric"
                    value={amountMaxInput}
                    onChange={(event) => setAmountMaxInput(event.target.value)}
                    placeholder="999"
                    className="h-9 rounded-lg"
                    aria-busy={amountFiltersPending}
                  />
                </div>
              </div>
            </PopoverContent>
          </Popover>

          <div className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-surface-lowest/70 p-1">
            <Button
              type="button"
              variant="ghost"
              className="h-8 gap-1.5 rounded-lg px-2.5 text-xs sm:text-sm"
              onClick={toggleSortField}
            >
              <SlidersHorizontal className="size-3.5" />
              {sort === "paidAt" ? "თარიღი" : "თანხა"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="h-8 gap-1.5 rounded-lg px-2.5 text-xs sm:text-sm"
              onClick={toggleSort}
            >
              {order === "asc" ? (
                <ArrowUp className="size-3.5" />
              ) : (
                <ArrowDown className="size-3.5" />
              )}
              {order === "asc" ? "ზრდადი" : "კლებადი"}
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/8 bg-black/10 px-4 py-2.5 sm:px-5">
          <p className="text-sm text-muted-foreground">
            შედეგი:{" "}
            <span className="font-semibold text-foreground tabular-nums">
              {invoices.isLoading ? "—" : total}
            </span>{" "}
            ინვოისი
          </p>
          {hasActiveFilters ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 rounded-lg text-sm"
              onClick={clearFilters}
            >
              გასუფთავება
            </Button>
          ) : null}
        </div>
      </div>

      {invoices.isLoading ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <div className="h-80 animate-pulse rounded-[1.75rem] bg-muted/50" />
          <div className="h-80 animate-pulse rounded-[1.75rem] bg-muted/50" />
        </div>
      ) : invoices.isError ? (
        <p className="mt-8 text-sm text-destructive">ინვოისები ვერ ჩაიტვირთა.</p>
      ) : total === 0 ? (
        <p className="mt-8 text-sm text-muted-foreground">
          {hasActiveFilters
            ? "ამ ფილტრებით ინვოისი ვერ მოიძებნა."
            : "გადახდილი ინვოისი ჯერ არ არის."}
        </p>
      ) : null}

      {total > 0 ? (
        <div
            className={cn(
              "mt-6 space-y-5 transition-opacity",
              (invoices.isFetching && !invoices.isLoading) ||
                amountFiltersPending
                ? "opacity-70"
                : undefined,
            )}
        >
          <ul className="grid list-none grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:gap-6">
            {items.map((invoice) => (
              <li key={invoice.id}>
                <InvoiceCard
                  invoice={invoice}
                  payer={{
                    fullName: invoice.instructor.fullName,
                    email: invoice.instructor.email,
                    avatarUrl: invoice.instructor.avatarUrl,
                  }}
                  onDownload={() =>
                    downloadInvoiceHtml(invoice, {
                      name: invoice.instructor.fullName,
                      email: invoice.instructor.email,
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
            pageSizeOptions={INVOICES_PAGE_SIZE_OPTIONS}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </div>
      ) : null}
    </PageFrame>
  );
}