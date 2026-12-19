"use client";

import { useQueryState } from "nuqs";
import { useCallback, useEffect, useRef, useState } from "react";

import { searchParams } from "@/lib/search-params";

const nuqsOpts = { history: "replace", shallow: true } as const;
const DEBOUNCE_MS = 500;

export function useTheoryCatalogTicketSearch() {
  const [ticketPage, setTicketPage] = useQueryState(
    "page",
    searchParams.page.withOptions(nuqsOpts),
  );
  const [ticketSearchQ, setTicketSearchQ] = useQueryState(
    "q",
    searchParams.q.withOptions(nuqsOpts),
  );

  const [searchInput, setSearchInput] = useState(ticketSearchQ);
  const [debouncedQ, setDebouncedQ] = useState(ticketSearchQ.trim());
  const [syncedUrlQ, setSyncedUrlQ] = useState(ticketSearchQ);
  if (ticketSearchQ !== syncedUrlQ) {
    setSyncedUrlQ(ticketSearchQ);
    setSearchInput(ticketSearchQ);
    setDebouncedQ(ticketSearchQ.trim());
  }

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const commitSearch = useCallback((value: string) => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    setDebouncedQ(value.trim());
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      commitSearch(searchInput);
    }, DEBOUNCE_MS);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [commitSearch, searchInput]);

  useEffect(() => {
    const next = debouncedQ;
    if (next === ticketSearchQ.trim()) return;
    void setTicketSearchQ(next || null);
    if (ticketPage !== 1) void setTicketPage(1);
  }, [
    debouncedQ,
    setTicketPage,
    setTicketSearchQ,
    ticketPage,
    ticketSearchQ,
  ]);

  const flushSearch = useCallback(() => {
    commitSearch(searchInput);
  }, [commitSearch, searchInput]);

  return {
    searchInput,
    setSearchInput,
    debouncedQ,
    flushSearch,
    ticketPage,
    setTicketPage,
  };
}