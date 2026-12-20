"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  History,
  Layers,
  RefreshCw,
  Search,
  Video,
} from "lucide-react";

import {
  LoadingCenter,
  LoadingFallback,
  LoadingRow,
} from "@/components/shared/loading";
import { Button } from "@/components/ui/button";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useGetMe } from "@/features/auth/login/hooks/login";
import { TheoryCatalogExamHero } from "@/features/theory/components/theory-catalog-exam-hero";
import { getQuizAttempt } from "@/features/quizzes/api/quizzes";
import { humanizeApiError } from "@/lib/api-errors";
import {
  TheoryCatalogPageSkeleton,
  TheoryTicketsGridSkeleton,
} from "@/features/theory/components/theory-catalog-skeleton";
import { TheoryCatalogTicketCard } from "@/features/theory/components/theory-catalog-ticket-card";
import {
  licenseHint,
  THEORY_QUICK_STUDY_MODES,
} from "@/features/theory/theory-catalog-copy";
import {
  useAbandonQuizExam,
  useLicenseCategories,
  usePublishedQuizzes,
  useQuizStudentState,
  useStartQuizAttempt,
} from "@/features/quizzes/hooks/quizzes";
import { LicenseCategoryPicker } from "@/features/quizzes/components/license-category-picker";
import { GroupedExamVariantToggle } from "@/features/quizzes/components/grouped-exam-variant-toggle";
import {
  getGroupedExamToggleOptions,
  groupedExamToggleAriaLabel,
} from "@/features/quizzes/grouped-exam-config";
import {
  DEFAULT_LICENSE_CATEGORY,
  defaultGroupedExamSubLicense,
  groupedExamSubLicenseForUrl,
  isGroupedStudyLicense,
  LICENSE_PICKER_CATEGORY_IDS,
  normalizeStudyLicense,
  parseGroupedExamSubLicense,
  parseLicenseCategoryId,
  readStoredLicenseCategory,
  resolveExamLicense,
  storeLicenseCategory,
  type LicenseCategoryId,
} from "@/features/quizzes/license-category";
import { THEORY_CATALOG_TICKETS_PER_PAGE } from "@/features/quizzes/api/quizzes";
import { useTheoryCatalogTicketSearch } from "@/features/theory/hooks/use-theory-catalog-ticket-search";
import { KVIZI_BASE_PATH, THEORY_BASE_PATH } from "@/lib/learning-paths";
import { cn } from "@/lib/utils";

function QuizCatalogInner() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const { data: me } = useGetMe();
  const canSeeExamHistory = me?.role === "USER";
  const {
    searchInput: ticketSearchInput,
    setSearchInput: setTicketSearchInput,
    debouncedQ: ticketSearchDebounced,
    flushSearch: flushTicketSearch,
    ticketPage,
    setTicketPage,
  } = useTheoryCatalogTicketSearch();

  const [studyLicense, setStudyLicense] = useState<LicenseCategoryId>(
    DEFAULT_LICENSE_CATEGORY,
  );
  const [examSubLicense, setExamSubLicense] = useState<LicenseCategoryId>("A");
  const [licenseReady, setLicenseReady] = useState(false);

  const examLicense = resolveExamLicense(studyLicense, examSubLicense);
  const groupedExamOptions = getGroupedExamToggleOptions(studyLicense);

  // URL (and stored default) is the source of truth for license pickers on this page.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const fromUrl = searchParams.get("license");
    const parsed = fromUrl
      ? parseLicenseCategoryId(fromUrl)
      : readStoredLicenseCategory();
    const nextStudy = normalizeStudyLicense(parsed);
    const nextSub = isGroupedStudyLicense(nextStudy)
      ? parseGroupedExamSubLicense(
          nextStudy,
          searchParams.get("examLicense"),
        )
      : defaultGroupedExamSubLicense(nextStudy);
    setStudyLicense(nextStudy);
    setExamSubLicense(nextSub);
    storeLicenseCategory(nextStudy);
    setLicenseReady(true);
  }, [searchParams]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const syncUrl = (
    nextStudy: LicenseCategoryId,
    nextExamSub: LicenseCategoryId,
  ) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("license", nextStudy);
    const examParam = groupedExamSubLicenseForUrl(nextStudy, nextExamSub);
    if (examParam) params.set("examLicense", examParam);
    else params.delete("examLicense");
    params.delete("page");
    router.replace(`${THEORY_BASE_PATH}?${params.toString()}`, { scroll: false });
  };

  const selectLicense = (next: LicenseCategoryId) => {
    const nextStudy = normalizeStudyLicense(next);
    const nextSub = defaultGroupedExamSubLicense(nextStudy);
    setStudyLicense(nextStudy);
    setExamSubLicense(nextSub);
    storeLicenseCategory(nextStudy);
    syncUrl(nextStudy, nextSub);
  };

  const selectExamSubLicense = (next: LicenseCategoryId) => {
    setExamSubLicense(next);
    syncUrl(studyLicense, next);
  };

  const goTicketPage = (nextPage: number) => {
    void setTicketPage(nextPage <= 1 ? null : nextPage);
  };

  const {
    data: categories = [],
    isLoading: categoriesLoading,
    isFetching: categoriesFetching,
  } = useLicenseCategories(licenseReady);
  const {
    data: ticketsPage,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = usePublishedQuizzes(
    studyLicense,
    ticketPage,
    licenseReady,
    undefined,
    ticketSearchDebounced,
  );
  const tickets = ticketsPage?.items ?? [];
  const ticketsTotal = ticketsPage?.total ?? 0;
  const ticketsPageCount = ticketsPage?.pageCount ?? 1;
  const { data: examState } = useQuizStudentState(licenseReady, examLicense);
  const startExam = useStartQuizAttempt();
  const abandonExam = useAbandonQuizExam();
  const [continuingExam, setContinuingExam] = useState(false);

  const activeStudyCategory =
    categories.find((row) => row.id === studyLicense) ??
    categories.find((row) => row.id === "B");

  const activeExamCategory =
    categories.find((row) => row.id === examLicense) ?? activeStudyCategory;

  const catalogBootstrapping =
    !licenseReady ||
    categoriesLoading ||
    (isLoading && tickets.length === 0 && !isError);
  const licenseStatsPending =
    catalogBootstrapping ||
    (categoriesFetching && !(activeExamCategory?.questionCount ?? 0));
  const hint = licenseHint(studyLicense);
  const ticketsSwitchLoading = !catalogBootstrapping && isLoading;
  const examQuestions =
    examState?.examQuestionCount ??
    activeExamCategory?.exam.questionCount ??
    30;
  const examMaxErrors =
    examState?.examMaxErrors ?? activeExamCategory?.exam.maxErrors ?? 5;
  const examTimeLimitSeconds =
    examState?.examTimeLimitSeconds ??
    activeExamCategory?.exam.timeLimitSeconds ??
    1800;
  const examMinutes = Math.max(1, Math.round(examTimeLimitSeconds / 60));
  const pushAttempt = useCallback(
    (attemptId: string) => {
      router.push(`${THEORY_BASE_PATH}/exam/attempt/${attemptId}`);
    },
    [router],
  );

  const ticketSearchActive = ticketSearchDebounced.length > 0;
  const ticketSearchPending =
    ticketSearchInput.trim() !== ticketSearchDebounced;

  // Clamp only when the current page query has settled — while fetching a new page,
  // `data` is briefly undefined and pageCount defaults to 1, which used to reset URL to page 1.
  useEffect(() => {
    if (ticketsPage == null) return;
    if (ticketPage > ticketsPageCount) {
      void setTicketPage(ticketsPageCount > 1 ? ticketsPageCount : null);
    }
  }, [setTicketPage, ticketPage, ticketsPageCount, ticketsPage]);

  const poolCount =
    examState?.poolQuestionCount ?? activeExamCategory?.questionCount ?? 0;
  const readinessPercent =
    examQuestions > 0
      ? Math.min(100, Math.round((poolCount / examQuestions) * 100))
      : 0;

  const continueExam = async () => {
    const inProgressId = examState?.inProgressAttemptId;
    if (!inProgressId) return;
    setContinuingExam(true);
    try {
      await getQuizAttempt(inProgressId);
      pushAttempt(inProgressId);
    } catch (error) {
      setContinuingExam(false);
      await queryClient.invalidateQueries({
        queryKey: ["quizzes", "exam-state"],
      });
      const message = humanizeApiError(error);
      if (/expired|ვადა|დრო გავიდ/i.test(message)) {
        toast.message("გამოცდის დრო ამოიწურა", {
          description: "შეგიძლია ახალი გამოცდა დაიწყო.",
        });
        router.push(`${THEORY_BASE_PATH}/results/${inProgressId}`);
        return;
      }
      toast.error(message);
    }
  };

  const startNewExam = () => {
    startExam.mutate(
      { license: examLicense },
      {
        onSuccess: (attempt) => pushAttempt(attempt.attemptId),
      },
    );
  };

  const restartExam = () => {
    abandonExam.mutate(examLicense, {
      onSuccess: () => {
        startExam.mutate(
          { license: examLicense },
          { onSuccess: (attempt) => pushAttempt(attempt.attemptId) },
        );
      },
    });
  };

  const categoryRows = useMemo(() => {
    if (categories.length > 0) {
      const byId = new Map(
        categories
          .filter(
            (row) =>
              row.id !== "AM" &&
              row.id !== "C1" &&
              row.id !== "D1" &&
              row.id !== "S",
          )
          .map((row) => {
            if (row.id === "A") {
              return {
                ...row,
                label: row.label || "AM, A, A1",
                shortLabel: row.shortLabel || "A",
                enabled: row.enabled || (row.questionCount ?? 0) > 0,
              };
            }
            if (row.id === "C") {
              return {
                ...row,
                label: row.label || "C, C1",
                shortLabel: row.shortLabel || "C",
                enabled: row.enabled || (row.questionCount ?? 0) > 0,
              };
            }
            if (row.id === "D") {
              return {
                ...row,
                label: row.label || "D, D1",
                shortLabel: row.shortLabel || "D",
                enabled: row.enabled || (row.questionCount ?? 0) > 0,
              };
            }
            if (row.id === "T") {
              return {
                ...row,
                label: row.label || "T, S",
                shortLabel: row.shortLabel || "T",
                enabled: row.enabled || (row.questionCount ?? 0) > 0,
              };
            }
            if (row.id === "TRAM" || row.id === "MIL") {
              return {
                ...row,
                enabled: row.enabled || (row.questionCount ?? 0) > 0,
              };
            }
            return row;
          })
          .map((row) => [row.id, row] as const),
      );
      return LICENSE_PICKER_CATEGORY_IDS.map((id) => byId.get(id)).filter(
        (row): row is NonNullable<typeof row> => row != null,
      );
    }
    return [
      {
        id: "B" as const,
        label: "B, B1",
        shortLabel: "B",
        enabled: true,
        examReady: false,
        questionCount: 0,
        ticketCount: 0,
        exam: {
          questionCount: 30,
          maxErrors: 5,
          timeLimitSeconds: 1800,
        },
      },
    ];
  }, [categories]);

  const examHeroLabel = isGroupedStudyLicense(studyLicense)
    ? `${activeStudyCategory?.label ?? studyLicense} (${examSubLicense} გამოცდა)`
    : (activeExamCategory?.label ?? "B, B1");

  const quickStudyIconTone: Record<
    (typeof THEORY_QUICK_STUDY_MODES)[number]["tone"],
    string
  > = {
    sky: "bg-sky-light text-sky-brand",
    error: "bg-red-50 text-destructive dark:bg-destructive/15",
    tertiary: "bg-green-light text-green-driving",
  };

  const examLaunching =
    continuingExam || startExam.isPending || abandonExam.isPending;

  return (
    <main className="min-h-screen max-w-full overflow-x-clip bg-surface">
      {examLaunching ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
          role="status"
          aria-live="polite"
          aria-busy="true"
        >
          <LoadingFallback
            className="py-0"
            message={
              continuingExam
                ? "გამოცდა იტვირთება..."
                : abandonExam.isPending
                  ? "ახალი გამოცდა მზადდება..."
                  : "გამოცდა იწყება..."
            }
            size={48}
          />
        </div>
      ) : null}
      <div className="mx-auto flex w-full min-w-0 max-w-[90rem] flex-col gap-6 overflow-x-clip px-3 py-6 sm:gap-8 sm:px-4 sm:py-8 md:px-6 md:py-10 lg:gap-10">
        {catalogBootstrapping ? (
          <TheoryCatalogPageSkeleton />
        ) : (
          <TooltipProvider delay={200}>
            <>
              <TheoryCatalogExamHero
                examQuestions={examQuestions}
                examMaxErrors={examMaxErrors}
                examMinutes={examMinutes}
                licenseLabel={examHeroLabel}
                questionCount={activeStudyCategory?.questionCount ?? 0}
                ticketCount={activeStudyCategory?.ticketCount ?? 0}
                readinessPercent={readinessPercent}
                statsPending={licenseStatsPending || !licenseReady}
                examTypeControl={
                  groupedExamOptions ? (
                    <GroupedExamVariantToggle
                      value={examSubLicense}
                      options={groupedExamOptions}
                      groupAriaLabel={groupedExamToggleAriaLabel(studyLicense)}
                      onChange={selectExamSubLicense}
                    />
                  ) : undefined
                }
                canStart={Boolean(examState?.canStartExam)}
                inProgress={Boolean(examState?.inProgressAttemptId)}
                continuing={continuingExam}
                restarting={
                  abandonExam.isPending ||
                  (startExam.isPending &&
                    Boolean(examState?.inProgressAttemptId))
                }
                starting={
                  startExam.isPending &&
                  !examState?.inProgressAttemptId &&
                  !abandonExam.isPending
                }
                onContinue={() => void continueExam()}
                onRestart={() => void restartExam()}
                onStart={startNewExam}
              />
              <p className="-mt-2 text-sm break-words text-muted-foreground sm:-mt-4">
                {hint.summary}
              </p>

              <section className="flex min-w-0 flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <LicenseCategoryPicker
                  categories={categoryRows}
                  value={studyLicense}
                  onChange={selectLicense}
                  className="min-w-0 flex-1"
                />

                <div className="relative w-full min-w-0 shrink-0 lg:w-80">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 size-[18px] -translate-y-1/2 text-muted-foreground"
                    aria-hidden
                  />
                  <input
                    type="search"
                    value={ticketSearchInput}
                    onChange={(e) => setTicketSearchInput(e.target.value)}
                    onBlur={flushTicketSearch}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") flushTicketSearch();
                    }}
                    placeholder="სათაური, კითხვა ან №…"
                    aria-label="ბილეთების ძებნა"
                    autoComplete="off"
                    className="w-full rounded-lg border border-border/70 bg-card py-2 pr-4 pl-9 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-secondary focus:ring-2 focus:ring-secondary/20 focus:outline-none"
                  />
                </div>
              </section>

              <section
                aria-labelledby="theory-tickets-heading"
                className="min-w-0 rounded-3xl border border-border/30 bg-linear-to-b from-sky-500/[0.04] via-transparent to-transparent p-4 sm:p-5 md:p-6"
              >
                <header className="mb-4 flex flex-wrap items-end justify-between gap-3 sm:mb-5">
                  <div className="min-w-0 space-y-1">
                    <p className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.14em] text-primary uppercase">
                      <Layers className="size-3.5" aria-hidden />
                      მოდულები
                    </p>
                    <h2
                      id="theory-tickets-heading"
                      className="text-xl font-semibold tracking-tight md:text-2xl"
                    >
                      ბილეთების კატალოგი
                    </h2>
                  </div>
                  {!isError ? (
                    <p className="text-sm text-muted-foreground tabular-nums">
                      {ticketSearchPending || (isFetching && !isLoading) ? (
                        <span className="inline-flex items-center gap-2">
                          <LoadingRow size={18} />
                          {ticketSearchPending ? "ძებნა…" : "განახლება…"}
                        </span>
                      ) : ticketSearchActive ? (
                        `${ticketsTotal} შედეგი · გვერდი ${ticketPage}/${ticketsPageCount}`
                      ) : (
                        `${ticketsTotal} ბილეთი · გვერდი ${ticketPage}/${ticketsPageCount}`
                      )}
                    </p>
                  ) : null}
                </header>

                <div className="relative">
                  {ticketsSwitchLoading ? (
                    <div
                      className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-background/55 backdrop-blur-[2px]"
                      aria-hidden
                    >
                      <LoadingCenter
                        size={36}
                        message="ბილეთები იტვირთება..."
                      />
                    </div>
                  ) : null}

                  {isError ? (
                    <div className="space-y-3 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-4">
                      <p className="text-sm text-destructive">
                        {error instanceof Error
                          ? error.message
                          : "ბილეთები ვერ ჩაიტვირთა"}
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isFetching}
                        onClick={() => void refetch()}
                      >
                        <RefreshCw className="size-4" />
                        ხელახლა
                      </Button>
                    </div>
                  ) : isLoading ? (
                    <TheoryTicketsGridSkeleton />
                  ) : tickets.length === 0 ? (
                    ticketSearchActive ? (
                      <p className="rounded-xl border border-border/60 bg-card px-4 py-8 text-center text-sm text-muted-foreground">
                        „{ticketSearchDebounced}“-ზე ბილეთი ვერ მოიძებნა. სცადე
                        სხვა სათაური, აღწერა ან ბილეთის ნომერი.
                      </p>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        ოფიციალური ბილეთები ჯერ ცარიელია — შეივსება ადმინიდან.
                        პრაქტიკისთვის გადადი{" "}
                        <Link
                          href={KVIZI_BASE_PATH}
                          className="font-medium text-primary hover:underline"
                        >
                          ქვიზზე
                        </Link>
                        .
                      </p>
                    )
                  ) : (
                    <ul className="grid grid-cols-1 items-stretch gap-5 p-1 sm:gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-7">
                      {tickets.map((quiz, index) => (
                        <li key={quiz.id} className="flex min-h-0">
                          <TheoryCatalogTicketCard
                            className="w-full"
                            quiz={quiz}
                            license={studyLicense}
                            index={index}
                          />
                        </li>
                      ))}
                    </ul>
                  )}

                  {ticketsPageCount > 1 && !isError ? (
                    <nav
                      className="mt-6 flex flex-wrap items-center justify-center gap-1"
                      aria-label="ბილეთების გვერდები"
                    >
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="outline"
                        disabled={ticketPage <= 1 || isFetching}
                        onClick={() => goTicketPage(ticketPage - 1)}
                      >
                        <ChevronLeft className="size-4" />
                      </Button>
                      {Array.from(
                        { length: Math.min(5, ticketsPageCount) },
                        (_, i) => {
                          const start = Math.max(
                            1,
                            Math.min(ticketPage - 2, ticketsPageCount - 4),
                          );
                          const n = start + i;
                          if (n > ticketsPageCount) return null;
                          return (
                            <Button
                              key={n}
                              type="button"
                              size="sm"
                              variant={n === ticketPage ? "default" : "ghost"}
                              className="min-w-9 tabular-nums"
                              disabled={isFetching}
                              onClick={() => goTicketPage(n)}
                            >
                              {n}
                            </Button>
                          );
                        },
                      )}
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="outline"
                        disabled={
                          ticketPage >= ticketsPageCount || isFetching
                        }
                        onClick={() => goTicketPage(ticketPage + 1)}
                      >
                        <ChevronRight className="size-4" />
                      </Button>
                      <span className="ml-2 text-xs text-muted-foreground tabular-nums">
                        {THEORY_CATALOG_TICKETS_PER_PAGE} / გვერდი
                      </span>
                    </nav>
                  ) : null}
                </div>
              </section>

              <section
                className="flex flex-col gap-4"
                aria-labelledby="quick-study-heading"
              >
                <div>
                  <h2
                    id="quick-study-heading"
                    className="text-xl font-semibold tracking-tight md:text-2xl"
                  >
                    სწრაფი რეჟიმები
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {canSeeExamHistory
                      ? "სწავლა, ისტორია და პრაქტიკული ქვიზი ერთ ადგილას."
                      : "გამოცდის ბილეთები და პრაქტიკული ქვიზი ერთ ადგილას."}
                  </p>
                </div>
                <ul
                  className={cn(
                    "grid grid-cols-1 gap-4",
                    canSeeExamHistory ? "md:grid-cols-3" : "md:grid-cols-2",
                  )}
                >
                  {THEORY_QUICK_STUDY_MODES.filter(
                    (mode) =>
                      !("requiresAuth" in mode && mode.requiresAuth) ||
                      canSeeExamHistory,
                  ).map((mode) => {
                    const href =
                      mode.id === "bank"
                        ? mode.href(studyLicense)
                        : mode.href();
                    const Icon =
                      mode.id === "bank"
                        ? BookOpen
                        : mode.id === "history"
                          ? History
                          : Video;
                    return (
                      <li key={mode.id}>
                        <Link
                          href={href}
                          className="group flex items-center justify-between gap-4 rounded-xl border border-border/60 bg-card p-4 shadow-sm transition duration-200 hover:border-primary/40 hover:bg-primary/[0.03] hover:shadow-md"
                        >
                          <div className="flex min-w-0 items-center gap-4">
                            <div
                              className={cn(
                                "flex size-12 shrink-0 items-center justify-center rounded-lg",
                                quickStudyIconTone[mode.tone],
                              )}
                            >
                              <Icon className="size-6" aria-hidden />
                            </div>
                            <div className="min-w-0">
                              <h3 className="font-semibold text-foreground transition group-hover:text-primary">
                                {mode.title}
                              </h3>
                              <p className="text-sm text-muted-foreground">
                                {mode.description}
                              </p>
                            </div>
                          </div>
                          <ArrowRight
                            className="size-5 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-primary"
                            aria-hidden
                          />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            </>
          </TooltipProvider>
        )}
      </div>
    </main>
  );
}

export function QuizCatalogPage() {
  return <QuizCatalogInner />;
}
