"use client";

import { useQueryState } from "nuqs";
import { useEffect, useState } from "react";

import type {
  AdminStudentFilter,
  AdminStudentOrder,
  AdminStudentPeriod,
  AdminStudentSort,
  ListStudentsParams,
} from "@/features/admin/api/students";
import { searchParams } from "@/lib/search-params";

const nuqsOpts = { history: "replace", shallow: true } as const;

export function useAdminStudentsQuery(resetPage: () => void) {
  const [urlQ, setUrlQ] = useQueryState(
    "adminStudentsQ",
    searchParams.adminStudentsQ.withOptions(nuqsOpts),
  );
  const [filter, setFilter] = useQueryState(
    "adminStudentsFilter",
    searchParams.adminStudentsFilter.withOptions(nuqsOpts),
  );
  const [sort, setSort] = useQueryState(
    "adminStudentsSort",
    searchParams.adminStudentsSort.withOptions(nuqsOpts),
  );
  const [order, setOrder] = useQueryState(
    "adminStudentsOrder",
    searchParams.adminStudentsOrder.withOptions(nuqsOpts),
  );
  const [period, setPeriod] = useQueryState(
    "adminStudentsPeriod",
    searchParams.adminStudentsPeriod.withOptions(nuqsOpts),
  );

  const [searchInput, setSearchInput] = useState(urlQ);
  const [committedUrlQ, setCommittedUrlQ] = useState(urlQ);
  if (urlQ !== committedUrlQ) {
    setCommittedUrlQ(urlQ);
    setSearchInput(urlQ);
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = searchInput.trim();
      if (next === urlQ.trim()) return;
      void setUrlQ(next || null);
      resetPage();
    }, 300);
    return () => window.clearTimeout(timer);
  }, [resetPage, searchInput, setUrlQ, urlQ]);

  const listParams: ListStudentsParams = {
    q: urlQ.trim() || undefined,
    filter: filter as AdminStudentFilter,
    sort: sort as AdminStudentSort,
    order: order as AdminStudentOrder,
    period: period as AdminStudentPeriod,
  };

  return {
    searchInput,
    setSearchInput,
    filter: filter as AdminStudentFilter,
    setFilter: (value: AdminStudentFilter) => {
      void setFilter(value);
      resetPage();
    },
    sort: sort as AdminStudentSort,
    setSort: (value: AdminStudentSort) => {
      void setSort(value);
      resetPage();
    },
    order: order as AdminStudentOrder,
    setOrder: (value: AdminStudentOrder) => {
      void setOrder(value);
      resetPage();
    },
    period: period as AdminStudentPeriod,
    setPeriod: (value: AdminStudentPeriod) => {
      void setPeriod(value);
      resetPage();
    },
    listParams,
    debouncedQ: urlQ.trim(),
  };
}