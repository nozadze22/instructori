"use client";

import { useQueryState } from "nuqs";

import { searchParams } from "@/lib/search-params";

export const INVOICES_DEFAULT_PAGE_SIZE = 6;

export const INVOICES_PAGE_SIZE_OPTIONS = [6, 12, 24] as const;

const nuqsOpts = { history: "replace" as const, shallow: true };

export type InvoicesPaginationScope = "admin" | "me";

function clampPageSize(size: number) {
  return Math.min(50, Math.max(1, size));
}

export function usePaymentInvoicesPagination(
  scope: InvoicesPaginationScope = "me",
) {
  const pageParser =
    scope === "admin" ? searchParams.invPage : searchParams.page;
  const perPageParser =
    scope === "admin"
      ? searchParams.invPerPage
      : searchParams.perPage.withDefault(INVOICES_DEFAULT_PAGE_SIZE);

  const [page, setPageRaw] = useQueryState(
    scope === "admin" ? "invPage" : "page",
    pageParser.withOptions(nuqsOpts),
  );
  const [pageSizeRaw, setPageSizeRaw] = useQueryState(
    scope === "admin" ? "invPerPage" : "perPage",
    perPageParser.withOptions(nuqsOpts),
  );

  const pageSize = clampPageSize(pageSizeRaw);
  const pageSafe = Math.max(1, page);

  function setPage(next: number) {
    const value = Math.max(1, next);
    void setPageRaw(value === 1 ? null : value);
  }

  function resetPage() {
    void setPageRaw(null);
  }

  function setPageSize(next: number) {
    const value = clampPageSize(next);
    void setPageSizeRaw(
      value === INVOICES_DEFAULT_PAGE_SIZE ? null : value,
    );
    void setPageRaw(null);
  }

  return {
    page: pageSafe,
    pageSize,
    setPage,
    resetPage,
    setPageSize,
  };
}