"use client";

import { useQueryState } from "nuqs";

import { searchParams } from "@/lib/search-params";

export const ADMIN_STUDENTS_DEFAULT_PAGE_SIZE = 10;

export const ADMIN_STUDENTS_PAGE_SIZE_OPTIONS = [10, 20, 50] as const;

const nuqsOpts = { history: "replace" as const, shallow: true };

function clampPageSize(size: number) {
  return Math.min(50, Math.max(1, size));
}

export function useAdminStudentsPagination() {
  const [page, setPageRaw] = useQueryState(
    "adminStudentsPage",
    searchParams.adminStudentsPage.withOptions(nuqsOpts),
  );
  const [pageSizeRaw, setPageSizeRaw] = useQueryState(
    "adminStudentsPerPage",
    searchParams.adminStudentsPerPage.withOptions(nuqsOpts),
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
      value === ADMIN_STUDENTS_DEFAULT_PAGE_SIZE ? null : value,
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