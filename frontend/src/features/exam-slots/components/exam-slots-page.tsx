"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowUp,
  Bell,
  BellOff,
  CalendarClock,
  CalendarDays,
  ExternalLink,
  Layers,
  MapPin,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { useQueryStates } from "nuqs";

import { LoadingCenter } from "@/components/shared/loading";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetMe } from "@/features/auth/login/hooks/login";
import type { ExamSlotKind } from "@/features/exam-slots/api/exam-slots";
import {
  flattenExamSlotPages,
  useDeleteExamSlotWatch,
  useExamSlotWatches,
  useExamSlots,
  useExamSlotsMeta,
  useExamSlotsSummary,
  useSaveExamSlotWatch,
} from "@/features/exam-slots/hooks/exam-slots";
import { searchParams } from "@/lib/search-params";
import { cn } from "@/lib/utils";

const KA_WEEKDAYS = ["კვი", "ორშ", "სამ", "ოთხ", "ხუთ", "პარ", "შაბ"] as const;
const KA_MONTHS = [
  "იანვარი",
  "თებერვალი",
  "მარტი",
  "აპრილი",
  "მაისი",
  "ივნისი",
  "ივლისი",
  "აგვისტო",
  "სექტემბერი",
  "ოქტომბერი",
  "ნოემბერი",
  "დეკემბერი",
] as const;

const nuqsOpts = { history: "replace", shallow: true } as const;

function formatUpdated(iso: string | null, locale: string) {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  if (locale === "ru") {
    try {
      return new Intl.DateTimeFormat("ru-RU", {
        dateStyle: "short",
        timeStyle: "short",
        timeZone: "Asia/Tbilisi",
      }).format(date);
    } catch {
      return iso;
    }
  }
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Tbilisi",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return `${value("day")}.${value("month")}.${value("year")}, ${value("hour")}:${value("minute")}`;
}

function formatDate(isoDate: string, locale: string) {
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return isoDate;
  if (locale === "ru") {
    try {
      return new Intl.DateTimeFormat("ru-RU", {
        weekday: "short",
        day: "numeric",
        month: "long",
      }).format(date);
    } catch {
      return isoDate;
    }
  }
  return `${KA_WEEKDAYS[date.getDay()]}, ${date.getDate()} ${KA_MONTHS[date.getMonth()]}`;
}

function scheduledFeeGel(categoryCode: number, stage?: "yard" | "city") {
  if (stage === "yard") return null;
  if (categoryCode === 3 || categoryCode === 4) return 90;
  return 150;
}

function loginHref(
  city: string | null,
  categoryCode: number,
  firstAttempt: boolean,
  kind: ExamSlotKind,
) {
  const params = new URLSearchParams();
  if (city) params.set("city", city);
  params.set("category", String(categoryCode));
  if (firstAttempt) params.set("first", "true");
  if (kind !== "all") params.set("kind", kind);
  return `/login?next=${encodeURIComponent(`/gamocdis-adgilebi?${params.toString()}`)}`;
}

export function ExamSlotsPage() {
  const t = useTranslations("examSlots");
  const locale = useLocale();
  const { data: me } = useGetMe();
  const [
    { city, category: categoryCode, first: firstAttempt, kind, page: urlPage },
    setFilters,
  ] = useQueryStates(
    {
      city: searchParams.examSlotCity,
      category: searchParams.examSlotCategory,
      first: searchParams.examSlotFirst,
      kind: searchParams.examSlotKind,
      page: searchParams.page,
    },
    nuqsOpts,
  );

  const meta = useExamSlotsMeta();
  const firstSummary = useExamSlotsSummary(categoryCode, true, kind);
  const repeatSummary = useExamSlotsSummary(categoryCode, false, kind);
  const summary = firstAttempt ? firstSummary : repeatSummary;
  const cities = summary.data?.cities ?? [];
  const firstSlotTotal = (firstSummary.data?.cities ?? []).reduce(
    (sum, item) => sum + item.slotCount,
    0,
  );
  const repeatSlotTotal = (repeatSummary.data?.cities ?? []).reduce(
    (sum, item) => sum + item.slotCount,
    0,
  );
  const cityValid = !city || cities.some((item) => item.id === city);
  const slots = useExamSlots(
    city ?? undefined,
    categoryCode,
    firstAttempt,
    kind,
    summary.isSuccess && !summary.isPlaceholderData && cityValid,
  );
  const dateGroups = useMemo(() => flattenExamSlotPages(slots.data), [slots.data]);
  const loadedPages = slots.data?.pages.length ?? 0;
  const lastLoadedPage = slots.data?.pages.at(-1)?.page ?? 0;
  const slotsArePlaceholder = slots.isPlaceholderData;
  const slotsHaveNextPage = slots.hasNextPage;
  const slotsAreFetchingNextPage = slots.isFetchingNextPage;
  const fetchNextSlotsPage = slots.fetchNextPage;
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [noticeOpen, setNoticeOpen] = useState(true);
  const watches = useExamSlotWatches(Boolean(me?.userId));
  const saveWatch = useSaveExamSlotWatch();
  const deleteWatch = useDeleteExamSlotWatch();

  const categories = meta.data?.categories ?? [];
  const selectedCategory = categories.find((item) => item.code === categoryCode);
  const totalSlots = cities.reduce((sum, item) => sum + item.slotCount, 0);
  const summaryLoading = !summary.data && (summary.isPending || summary.isFetching);
  const slotsLoading =
    !slots.data &&
    summary.isSuccess &&
    (!cityValid || slots.isPending || slots.isFetching);
  const resultsRefreshing =
    Boolean(summary.data || slots.data) &&
    (summary.isPlaceholderData || slotsArePlaceholder);
  const updatedAt =
    slots.data?.pages[0]?.lastSuccessAt ??
    summary.data?.lastSuccessAt ??
    meta.data?.lastSuccessAt ??
    null;
  const watching = Boolean(
    city &&
      watches.data?.some(
        (watch) =>
          watch.centerId === city && watch.categoryCode === categoryCode,
      ),
  );

  useEffect(() => {
    if (!city || !summary.data) return;
    if (!summary.data.cities.some((item) => item.id === city)) {
      void setFilters({ city: null, page: 1 });
    }
  }, [city, setFilters, summary.data]);

  useEffect(() => {
    if (slotsArePlaceholder) return;
    if (urlPage > loadedPages && slotsHaveNextPage && !slotsAreFetchingNextPage) {
      void fetchNextSlotsPage();
    }
  }, [
    urlPage,
    loadedPages,
    slotsHaveNextPage,
    slotsAreFetchingNextPage,
    slotsArePlaceholder,
    fetchNextSlotsPage,
  ]);

  useEffect(() => {
    if (slotsArePlaceholder) return;
    if (lastLoadedPage > urlPage) {
      void setFilters({ page: lastLoadedPage });
    }
  }, [lastLoadedPage, slotsArePlaceholder, urlPage, setFilters]);

  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 480);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !slotsHaveNextPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry?.isIntersecting && slotsHaveNextPage && !slotsAreFetchingNextPage) {
          void fetchNextSlotsPage();
        }
      },
      { rootMargin: "240px 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [slotsHaveNextPage, slotsAreFetchingNextPage, fetchNextSlotsPage, dateGroups.length]);

  return (
    <main className="min-h-screen bg-surface-lowest px-4 py-8 md:px-6">
      <Dialog open={noticeOpen} onOpenChange={setNoticeOpen}>
        <DialogContent
          showCloseButton={false}
          overlayClassName="bg-slate-900/35 supports-backdrop-filter:backdrop-blur-sm"
          className="gap-0 overflow-hidden rounded-[1.75rem] border-0 bg-card p-0 shadow-[0_24px_60px_rgba(15,23,42,0.18)] ring-1 ring-black/5 sm:max-w-lg"
        >
          <div className="bg-primary px-6 pt-7 pb-6 text-primary-foreground">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-white/15">
              <CalendarClock className="size-6" />
            </span>
            <DialogHeader className="mt-4 gap-2 text-left">
              <DialogTitle className="text-[1.35rem] leading-7 font-extrabold tracking-tight text-primary-foreground">
                {t("noticeTitle")}
              </DialogTitle>
              <DialogDescription className="text-sm leading-6 text-primary-foreground/85">
                {t("noticeLead")}
              </DialogDescription>
            </DialogHeader>
          </div>
          <div className="grid gap-3 px-6 py-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-surface-low px-4 py-3">
                <p className="text-lg font-extrabold tracking-tight">{t("noticeInterval")}</p>
                <p className="mt-1 text-xs text-muted-foreground">{t("noticeIntervalHint")}</p>
              </div>
              <div className="rounded-2xl bg-surface-low px-4 py-3">
                <p className="text-lg font-extrabold tracking-tight">{t("noticeTime")}</p>
                <p className="mt-1 text-xs text-muted-foreground">{t("noticeTimeHint")}</p>
              </div>
            </div>
            <p className="text-sm leading-6 text-muted-foreground">{t("noticeCheck")}</p>
            <Button
              type="button"
              className="mt-1 h-12 w-full cursor-pointer rounded-2xl text-sm font-semibold"
              onClick={() => setNoticeOpen(false)}
            >
              {t("noticeConfirm")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <div className="mx-auto flex max-w-6xl flex-col gap-6">
        <header className="rounded-3xl border border-border bg-card px-5 py-6 shadow-sm md:px-7">
          <p className="text-xs font-semibold tracking-[0.18em] text-primary uppercase">
            {t("eyebrow")}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">
            {t("title")}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            {t("lead")}
          </p>
          <p className="mt-4 inline-flex rounded-full bg-surface-low px-3 py-1 text-xs text-muted-foreground">
            {updatedAt
              ? t("updated", {
                  time: formatUpdated(updatedAt, locale) ?? "",
                })
              : t("waitingSync")}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">{t("dailyRefresh")}</p>
        </header>

        <section className="rounded-3xl border border-border bg-card p-4 shadow-sm md:p-5">
          <p className="mb-2 text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            {t("categoryLabel")}
          </p>
          <div className="flex flex-wrap gap-2">
            {meta.isPending
              ? Array.from({ length: 6 }).map((_, index) => (
                  <Skeleton key={index} className="h-9 w-24 rounded-full" />
                ))
              : categories.map((category) => (
                  <button
                    key={category.code}
                    type="button"
                    onClick={() => void setFilters({ category: category.code, page: 1 })}
                    className={cn(
                      "cursor-pointer rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors",
                      category.code === categoryCode
                        ? "border-primary bg-primary text-primary-foreground shadow-sm"
                        : "border-border bg-surface-lowest text-foreground hover:border-primary/50 hover:bg-primary/5",
                    )}
                  >
                    {locale === "ru" ? category.nameRu : category.nameKa}
                  </button>
                ))}
          </div>
        </section>

        <section className="rounded-3xl border border-primary/20 bg-card p-4 shadow-sm md:p-5">
          <div className="mb-4">
            <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
              {t("attemptLabel")}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{t("attemptLead")}</p>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <button
              type="button"
              aria-pressed={!firstAttempt}
              onClick={() => void setFilters({ first: false, page: 1 })}
              className={cn(
                "cursor-pointer rounded-2xl border p-4 text-left transition hover:-translate-y-0.5 hover:shadow-md",
                !firstAttempt
                  ? "border-primary bg-primary text-primary-foreground shadow-md"
                  : "border-border bg-surface-lowest hover:border-primary/40",
              )}
            >
              <span className="flex flex-wrap items-start justify-between gap-2">
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    className={cn(
                      "flex size-9 shrink-0 items-center justify-center rounded-full",
                      !firstAttempt ? "bg-white/15" : "bg-primary/10 text-primary",
                    )}
                  >
                    <RotateCcw className="size-4" />
                  </span>
                  <span className="text-base font-semibold">{t("repeatAttempt")}</span>
                </span>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold",
                    !firstAttempt ? "bg-white/15" : "bg-surface-low text-muted-foreground",
                  )}
                >
                  {repeatSummary.data ? t("slotCount", { count: repeatSlotTotal }) : "—"}
                </span>
              </span>
              <span
                className={cn(
                  "mt-3 block text-sm leading-6",
                  !firstAttempt ? "text-primary-foreground/85" : "text-muted-foreground",
                )}
              >
                {t("repeatAttemptLead")}
              </span>
            </button>
            <button
              type="button"
              aria-pressed={firstAttempt}
              onClick={() => void setFilters({ first: true, page: 1 })}
              className={cn(
                "cursor-pointer rounded-2xl border p-4 text-left transition hover:-translate-y-0.5 hover:shadow-md",
                firstAttempt
                  ? "border-primary bg-primary text-primary-foreground shadow-md"
                  : "border-border bg-surface-lowest hover:border-primary/40",
              )}
            >
              <span className="flex flex-wrap items-start justify-between gap-2">
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    className={cn(
                      "flex size-9 shrink-0 items-center justify-center rounded-full",
                      firstAttempt ? "bg-white/15" : "bg-primary/10 text-primary",
                    )}
                  >
                    <Sparkles className="size-4" />
                  </span>
                  <span className="text-base font-semibold">{t("firstAttempt")}</span>
                </span>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold",
                    firstAttempt ? "bg-white/15" : "bg-surface-low text-muted-foreground",
                  )}
                >
                  {firstSummary.data ? t("slotCount", { count: firstSlotTotal }) : "—"}
                </span>
              </span>
              <span
                className={cn(
                  "mt-3 block text-sm leading-6",
                  firstAttempt ? "text-primary-foreground/85" : "text-muted-foreground",
                )}
              >
                {t("firstAttemptLead")}
              </span>
            </button>
          </div>
        </section>

        {summaryLoading ? (
          <LoadingCenter className="py-10" message={t("loading")} />
        ) : summary.isError ? (
          <p className="text-sm text-muted-foreground">{t("loadError")}</p>
        ) : (
          <section
            className={cn(
              "grid grid-cols-2 gap-3 transition-opacity lg:grid-cols-5",
              resultsRefreshing && "opacity-60",
            )}
          >
            <button
              type="button"
              onClick={() => void setFilters({ city: null, page: 1 })}
              className={cn(
                "cursor-pointer rounded-2xl border bg-card p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md",
                !city
                  ? "border-primary bg-primary/5 ring-2 ring-primary/15"
                  : "border-border",
              )}
            >
              <p className="text-sm font-semibold">{t("allCities")}</p>
              <p className="mt-3 text-2xl font-semibold tracking-tight">{totalSlots}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{t("slots")}</p>
            </button>
            {cities.map((item) => {
              const selected = city === item.id;
              const empty = item.slotCount === 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => void setFilters({ city: item.id, page: 1 })}
                  className={cn(
                    "cursor-pointer rounded-2xl border bg-card p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md",
                    selected
                      ? "border-primary bg-primary/5 ring-2 ring-primary/15"
                      : "border-border",
                    empty && !selected && "opacity-70",
                  )}
                >
                  <p className="flex items-center gap-1.5 text-sm font-semibold">
                    <MapPin className="size-3.5 text-primary" />
                    {item.name}
                  </p>
                  <p
                    className={cn(
                      "mt-3 text-2xl font-semibold tracking-tight",
                      empty ? "text-muted-foreground" : "text-foreground",
                    )}
                  >
                    {item.slotCount}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{t("slots")}</p>
                </button>
              );
            })}
          </section>
        )}

        <div className={cn("grid gap-3", city ? "sm:grid-cols-2" : "sm:max-w-md")}>
          {city ? (
            me ? (
              watching ? (
                <Button
                  variant="outline"
                  className="h-12 cursor-pointer rounded-2xl border-border bg-card px-4 text-sm font-semibold shadow-sm hover:border-primary/40 hover:bg-primary/5"
                  onClick={() =>
                    deleteWatch.mutate({ centerId: city, categoryCode })
                  }
                >
                  <span className="flex size-8 items-center justify-center rounded-full bg-surface-low">
                    <BellOff className="size-4" />
                  </span>
                  {t("unwatch")}
                </Button>
              ) : (
                <Button
                  className="h-12 cursor-pointer rounded-2xl px-4 text-sm font-semibold shadow-sm"
                  onClick={() =>
                    saveWatch.mutate({
                      centerIds: [city],
                      categoryCode,
                      isFirstAttempt: firstAttempt,
                    })
                  }
                >
                  <span className="flex size-8 items-center justify-center rounded-full bg-white/15">
                    <Bell className="size-4" />
                  </span>
                  {t("watch")}
                </Button>
              )
            ) : (
              <Button
                nativeButton={false}
                className="h-12 cursor-pointer rounded-2xl px-4 text-sm font-semibold shadow-sm"
                render={
                  <Link href={loginHref(city, categoryCode, firstAttempt, kind)} />
                }
              >
                <span className="flex size-8 items-center justify-center rounded-full bg-white/15">
                  <Bell className="size-4" />
                </span>
                {t("watchLogin")}
              </Button>
            )
          ) : null}
          <Button
            variant="outline"
            nativeButton={false}
            className="h-12 cursor-pointer rounded-2xl border-primary/20 bg-card px-4 text-sm font-semibold text-foreground shadow-sm hover:border-primary/40 hover:bg-primary/5"
            render={
              <a
                href={
                  slots.data?.pages[0]?.bookingUrl ??
                  meta.data?.bookingUrl ??
                  "https://exam-booking.sa.gov.ge/practical-exam"
                }
                target="_blank"
                rel="noreferrer"
              />
            }
          >
            <span className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-primary">
              <ExternalLink className="size-4" />
            </span>
            {t("bookOfficial")}
          </Button>
        </div>

        {selectedCategory?.stage === "yard" ? (
          <p className="rounded-2xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
            {t("yardHint")}
          </p>
        ) : null}

        <section className="rounded-3xl border border-primary/15 bg-card p-4 shadow-sm md:p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-sm font-semibold">{t("kindFilterTitle")}</p>
            <p className="hidden text-xs text-muted-foreground sm:block">{t("legendNote")}</p>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            <button
              type="button"
              aria-pressed={kind === "all"}
              onClick={() => void setFilters({ kind: "all", page: 1 })}
              className={cn(
                "cursor-pointer rounded-2xl border p-4 text-left transition hover:-translate-y-0.5 hover:shadow-md",
                kind === "all"
                  ? "border-primary bg-primary text-primary-foreground shadow-md"
                  : "border-border bg-surface-lowest hover:border-primary/40",
              )}
            >
              <span className="flex items-start justify-between gap-2">
                <span className="flex items-center gap-2">
                  <span
                    className={cn(
                      "flex size-8 items-center justify-center rounded-full",
                      kind === "all" ? "bg-white/15" : "bg-primary/10 text-primary",
                    )}
                  >
                    <Layers className="size-4" />
                  </span>
                  <span className="text-sm font-semibold">{t("allKinds")}</span>
                </span>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-xs font-semibold",
                    kind === "all" ? "bg-white/15" : "bg-surface-low text-muted-foreground",
                  )}
                >
                  {t("allKindsFee")}
                </span>
              </span>
              <span
                className={cn(
                  "mt-3 block text-sm leading-6",
                  kind === "all" ? "text-primary-foreground/85" : "text-muted-foreground",
                )}
              >
                {t("allKindsLead")}
              </span>
            </button>
            <button
              type="button"
              aria-pressed={kind === "scheduled"}
              onClick={() => void setFilters({ kind: "scheduled", page: 1 })}
              className={cn(
                "cursor-pointer rounded-2xl border p-4 text-left transition hover:-translate-y-0.5 hover:shadow-md",
                kind === "scheduled"
                  ? "border-primary bg-primary text-primary-foreground shadow-md"
                  : "border-border bg-surface-lowest hover:border-primary/40",
              )}
            >
              <span className="flex items-start justify-between gap-2">
                <span className="flex items-center gap-2">
                  <span
                    className={cn(
                      "flex size-8 items-center justify-center rounded-full",
                      kind === "scheduled" ? "bg-white/15" : "bg-primary/10 text-primary",
                    )}
                  >
                    <CalendarDays className="size-4" />
                  </span>
                  <span className="text-sm font-semibold">{t("scheduled")}</span>
                </span>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-xs font-semibold",
                    kind === "scheduled" ? "bg-white/15" : "bg-surface-low text-foreground",
                  )}
                >
                  {scheduledFeeGel(categoryCode, selectedCategory?.stage) != null
                    ? `${scheduledFeeGel(categoryCode, selectedCategory?.stage)} ₾`
                    : t("feeOnBooking")}
                </span>
              </span>
              <span
                className={cn(
                  "mt-3 block text-sm leading-6",
                  kind === "scheduled" ? "text-primary-foreground/85" : "text-muted-foreground",
                )}
              >
                {t("legendScheduled")}
              </span>
            </button>
            <button
              type="button"
              aria-pressed={kind === "unscheduled"}
              onClick={() => void setFilters({ kind: "unscheduled", page: 1 })}
              className={cn(
                "cursor-pointer rounded-2xl border p-4 text-left transition hover:-translate-y-0.5 hover:shadow-md",
                kind === "unscheduled"
                  ? "border-primary bg-primary text-primary-foreground shadow-md"
                  : "border-primary/30 bg-primary/5 hover:border-primary/50",
              )}
            >
              <span className="flex items-start justify-between gap-2">
                <span className="flex items-center gap-2">
                  <span
                    className={cn(
                      "flex size-8 items-center justify-center rounded-full",
                      kind === "unscheduled" ? "bg-white/15" : "bg-primary/15 text-primary",
                    )}
                  >
                    <Sparkles className="size-4" />
                  </span>
                  <span className="text-sm font-semibold">{t("unscheduled")}</span>
                </span>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-xs font-semibold",
                    kind === "unscheduled" ? "bg-white/15" : "bg-primary/10 text-primary",
                  )}
                >
                  {t("unscheduledFee")}
                </span>
              </span>
              <span
                className={cn(
                  "mt-3 block text-sm leading-6",
                  kind === "unscheduled" ? "text-primary-foreground/85" : "text-muted-foreground",
                )}
              >
                {t("legendUnscheduled")}
              </span>
            </button>
          </div>
          <p className="mt-3 text-xs text-muted-foreground sm:hidden">{t("legendNote")}</p>
        </section>

        {resultsRefreshing ? (
          <p className="text-xs text-muted-foreground" role="status">
            {t("refreshing")}
          </p>
        ) : null}

        {summaryLoading ? null : summary.isError || slots.isError ? (
          <p className="text-sm text-muted-foreground">{t("loadError")}</p>
        ) : slotsLoading ? (
          <LoadingCenter className="py-12" message={t("loading")} />
        ) : dateGroups.length ? (
          <div
            className={cn(
              "space-y-4 transition-opacity",
              resultsRefreshing && "opacity-60",
            )}
            aria-busy={resultsRefreshing}
          >
            {dateGroups.map((group) => {
              const pricedCount = group.slots.filter((slot) => slot.priceGel != null).length;
              const dayKind =
                pricedCount === 0
                  ? t("scheduled")
                  : pricedCount === group.slots.length
                    ? t("unscheduled")
                    : `${t("scheduled")} · ${t("unscheduled")}`;
              return (
              <section
                key={group.date}
                className="rounded-3xl border border-border bg-card p-4 shadow-sm md:p-5"
              >
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                  <h2 className="flex items-center gap-2 text-sm font-semibold">
                    <span className="flex size-8 items-center justify-center rounded-full bg-primary/10">
                      <CalendarClock className="size-4 text-primary" />
                    </span>
                    {formatDate(group.date, locale)}
                  </h2>
                  <p className="rounded-full bg-surface-low px-2.5 py-1 text-xs text-muted-foreground">
                    {t("slotCount", { count: group.slots.length })} · {dayKind}
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {group.slots.map((slot) => {
                    const unscheduled = slot.priceGel != null;
                    const fee = unscheduled
                      ? slot.priceGel
                      : scheduledFeeGel(categoryCode, selectedCategory?.stage);
                    return (
                    <div
                      key={slot.id}
                      className={cn(
                        "rounded-2xl border px-3.5 py-3.5",
                        unscheduled
                          ? "border-primary/25 bg-primary/5"
                          : "border-border bg-surface-lowest",
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xl font-semibold tracking-tight">{slot.time}</p>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[11px] font-medium",
                            unscheduled
                              ? "bg-primary/10 text-primary"
                              : "bg-surface-low text-muted-foreground",
                          )}
                        >
                          {unscheduled ? t("unscheduled") : t("scheduled")}
                        </span>
                      </div>
                      <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                        <MapPin className="size-3" />
                        {slot.cityName}
                      </p>
                      <p className="mt-3 text-sm font-semibold">
                        {fee != null ? `${fee} ₾` : t("feeOnBooking")}
                      </p>
                    </div>
                    );
                  })}
                </div>
              </section>
              );
            })}
            <div ref={sentinelRef} className="h-8" />
            {slots.isFetchingNextPage ? (
              <LoadingCenter className="py-6" message={t("loadingMore")} />
            ) : null}
          </div>
        ) : (
          <Empty className="rounded-3xl border border-border bg-card">
            <EmptyHeader>
              <EmptyMedia>
                <CalendarClock />
              </EmptyMedia>
              <EmptyTitle>{t("emptyTitle")}</EmptyTitle>
              <EmptyDescription>{t("emptyLead")}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </div>
      {showBackToTop ? (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="fixed right-3 bottom-[4.75rem] z-40 inline-flex size-11 cursor-pointer items-center justify-center rounded-full border border-white/70 bg-primary text-primary-foreground shadow-[0_10px_24px_rgba(15,23,42,0.18)] ring-4 ring-white/80 transition hover:-translate-y-0.5 hover:bg-primary/90 sm:right-4 sm:bottom-20 sm:h-11 sm:w-auto sm:gap-2 sm:px-4 sm:text-sm sm:font-semibold"
          aria-label={t("backToTop")}
        >
          <ArrowUp className="size-4" />
          <span className="hidden sm:inline">{t("backToTop")}</span>
        </button>
      ) : null}
    </main>
  );
}
