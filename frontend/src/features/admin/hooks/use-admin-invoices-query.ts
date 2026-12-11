"use client";

import { useQueryState } from "nuqs";
import { useEffect, useMemo, useState } from "react";

import type { AdminInvoiceListParams } from "@/features/payments/api/payments";
import { searchParams } from "@/lib/search-params";

const nuqsOpts = { history: "replace", shallow: true } as const;

const AMOUNT_DEBOUNCE_MS = 400;

function parseAmount(value: string): number | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const n = Number.parseInt(trimmed, 10);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

function digitsOnly(value: string) {
  return value.replace(/[^\d]/g, "");
}

export function useAdminInvoicesQuery(
  page: number,
  pageSize: number,
  resetPage: () => void,
) {
  const [urlQ, setUrlQ] = useQueryState(
    "invQ",
    searchParams.invQ.withOptions(nuqsOpts),
  );
  const [instructorId, setInstructorId] = useQueryState(
    "invInstructor",
    searchParams.invInstructor.withOptions(nuqsOpts),
  );
  const [period, setPeriod] = useQueryState(
    "invPeriod",
    searchParams.invPeriod.withOptions(nuqsOpts),
  );
  const [amountMinRaw, setAmountMinUrl] = useQueryState(
    "invAmountMin",
    searchParams.invAmountMin.withOptions(nuqsOpts),
  );
  const [amountMaxRaw, setAmountMaxUrl] = useQueryState(
    "invAmountMax",
    searchParams.invAmountMax.withOptions(nuqsOpts),
  );
  const [sort, setSort] = useQueryState(
    "invSort",
    searchParams.invSort.withOptions(nuqsOpts),
  );
  const [order, setOrder] = useQueryState(
    "invOrder",
    searchParams.invOrder.withOptions(nuqsOpts),
  );

  const [searchInput, setSearchInput] = useState(urlQ);
  const [amountMinInput, setAmountMinInput] = useState(amountMinRaw);
  const [amountMaxInput, setAmountMaxInput] = useState(amountMaxRaw);

  const [committedUrlQ, setCommittedUrlQ] = useState(urlQ);
  if (urlQ !== committedUrlQ) {
    setCommittedUrlQ(urlQ);
    setSearchInput(urlQ);
  }

  const [committedAmountMin, setCommittedAmountMin] = useState(amountMinRaw);
  if (amountMinRaw !== committedAmountMin) {
    setCommittedAmountMin(amountMinRaw);
    setAmountMinInput(amountMinRaw);
  }

  const [committedAmountMax, setCommittedAmountMax] = useState(amountMaxRaw);
  if (amountMaxRaw !== committedAmountMax) {
    setCommittedAmountMax(amountMaxRaw);
    setAmountMaxInput(amountMaxRaw);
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

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const nextMin = digitsOnly(amountMinInput);
      const nextMax = digitsOnly(amountMaxInput);
      const currentMin = digitsOnly(amountMinRaw);
      const currentMax = digitsOnly(amountMaxRaw);
      if (nextMin === currentMin && nextMax === currentMax) return;
      void setAmountMinUrl(nextMin || null);
      void setAmountMaxUrl(nextMax || null);
      resetPage();
    }, AMOUNT_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [
    amountMaxInput,
    amountMaxRaw,
    amountMinInput,
    amountMinRaw,
    resetPage,
    setAmountMaxUrl,
    setAmountMinUrl,
  ]);

  const listParams: AdminInvoiceListParams = useMemo(
    () => ({
      page,
      pageSize,
      q: urlQ.trim() || undefined,
      instructorId: instructorId.trim() || undefined,
      period,
      amountMin: parseAmount(amountMinRaw),
      amountMax: parseAmount(amountMaxRaw),
      sort,
      order,
    }),
    [
      amountMaxRaw,
      amountMinRaw,
      instructorId,
      order,
      page,
      pageSize,
      period,
      sort,
      urlQ,
    ],
  );

  const amountFiltersPending =
    digitsOnly(amountMinInput) !== digitsOnly(amountMinRaw) ||
    digitsOnly(amountMaxInput) !== digitsOnly(amountMaxRaw);

  return {
    searchInput,
    setSearchInput,
    instructorId: instructorId.trim(),
    setInstructorId: (value: string) => {
      void setInstructorId(value || null);
      resetPage();
    },
    period,
    setPeriod: (value: typeof period) => {
      void setPeriod(value);
      resetPage();
    },
    amountMinInput,
    setAmountMinInput: (value: string) => setAmountMinInput(digitsOnly(value)),
    amountMaxInput,
    setAmountMaxInput: (value: string) => setAmountMaxInput(digitsOnly(value)),
    clearAmountFilters: () => {
      setAmountMinInput("");
      setAmountMaxInput("");
      void setAmountMinUrl(null);
      void setAmountMaxUrl(null);
    },
    amountFiltersPending,
    sort,
    setSort,
    order,
    setOrder,
    listParams,
    debouncedQ: urlQ.trim(),
    committedAmountMin: amountMinRaw,
    committedAmountMax: amountMaxRaw,
  };
}