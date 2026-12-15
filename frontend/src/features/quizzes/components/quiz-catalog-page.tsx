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
  Filter,
  History,
  Layers,
  RefreshCw,
  Video,
} from "lucide-react";

import { LoadingCenter, LoadingRow } from "@/components/shared/loading";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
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
import {
  DEFAULT_LICENSE_CATEGORY,
  parseLicenseCategoryId,
  readStoredLicenseCategory,
  storeLicenseCategory,
  type LicenseCategoryId,
} from "@/features/quizzes/license-category";
import { THEORY_CATALOG_TICKETS_PER_PAGE } from "@/features/quizzes/api/quizzes";
import { KVIZI_BASE_PATH, THEORY_BASE_PATH } from "@/lib/learning-paths";
import { cn } from "@/lib/utils";

function QuizCatalogInner() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const ticketPage = Math.max(
    1,
    Number(searchParams.get("page")) || 1,
  );

  const [license, setLicense] = useState<LicenseCategoryId>(
    DEFAULT_LICENSE_CATEGORY,
  );
  const [licenseReady, setLicenseReady] = useState(false);
  const [ticketQuery, setTicketQuery] = useState("");

  useEffect(() => {
    const fromUrl = searchParams.get("license");
    const next = fromUrl
      ? parseLicenseCategoryId(fromUrl)
      : readStoredLicenseCategory();
    setLicense(next);
    storeLicenseCategory(next);
    setLicenseReady(true);
  }, [searchParams]);

  const selectLicense = (next: LicenseCategoryId) => {
    setLicense(next);
    storeLicenseCategory(next);
    const params = new URLSearchParams(searchParams.toString());
    params.set("license", next);
    params.delete("page");
    router.replace(`${THEORY_BASE_PATH}?${params.toString()}`, { scroll: false });
  };

  const goTicketPage = (nextPage: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("license", license);
    if (nextPage <= 1) params.delete("page");
    else params.set("page", String(nextPage));
    router.replace(`${THEORY_BASE_PATH}?${params.toString()}`, {
      scroll: false,
    });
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
  } = usePublishedQuizzes(license, ticketPage, licenseReady);
  const tickets = ticketsPage?.items ?? [];
  const ticketsTotal = ticketsPage?.total ?? 0;
  const ticketsPageCount = ticketsPage?.pageCount ?? 1;
  const { data: examState } = useQuizStudentState(licenseReady, license);
  const startExam = useStartQuizAttempt();
  const abandonExam = useAbandonQuizExam();
  const [continuingExam, setContinuingExam] = useState(false);

  const activeCategory =
    categories.find((row) => row.id === license) ??
    categories.find((row) => row.id === "B");

  const catalogBootstrapping =
    !licenseReady ||
    categoriesLoading ||
    (isLoading && tickets.length === 0 && !isError);
  const licenseStatsPending =
    catalogBootstrapping ||
    (categoriesFetching && !(activeCategory?.questionCount ?? 0));
  const hint = licenseHint(license);
  const ticketsSwitchLoading = !catalogBootstrapping && isLoading;
  const examQuestions =
    examState?.examQuestionCount ??
    activeCategory?.exam.questionCount ??
    30;
  const examMaxErrors =
    examState?.examMaxErrors ?? activeCategory?.exam.maxErrors ?? 5;
  const examTimeLimitSeconds =
    examState?.examTimeLimitSeconds ??
    activeCategory?.exam.timeLimitSeconds ??
    1200;
  const examMinutes = Math.max(1, Math.round(examTimeLimitSeconds / 60));
  const pushAttempt = useCallback(
    (attemptId: string) => {
      router.push(`${THEORY_BASE_PATH}/exam/attempt/${attemptId}`);
    },
    [router],
  );

  const filteredTickets = useMemo(() => {
    const q = ticketQuery.trim().toLowerCase();
    if (!q) return tickets;
    return tickets.filter((quiz) => {
      const haystack = [
        quiz.title,
        quiz.slug,
        quiz.description ?? "",
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [tickets, ticketQuery]);

  const poolCount =
    examState?.poolQuestionCount ?? activeCategory?.questionCount ?? 0;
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
    } finally {
      setContinuingExam(false);
    }
  };

  const startNewExam = () => {
    startExam.mutate(
      { license },
      {
        onSuccess: (attempt) => pushAttempt(attempt.attemptId),
      },
    );
  };

  const restartExam = () => {
    abandonExam.mutate(license, {
      onSuccess: () => {
        startExam.mutate(
          { license },
          { onSuccess: (attempt) => pushAttempt(attempt.attemptId) },
        );
      },
    });
  };

  const categoryRows =
    categories.length > 0
      ? categories
      : [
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

  const quickStudyIconTone: Record<
    (typeof THEORY_QUICK_STUDY_MODES)[number]["tone"],
    string
  > = {
    sky: "bg-sky-light text-sky-brand",
    error: "bg-red-50 text-destructive dark:bg-destructive/15",
    tertiary: "bg-green-light text-green-driving",
  };

  return (
    <main className="min-h-screen bg-surface">
      <div className="mx-auto flex w-full max-w-[90rem] flex-col gap-8 px-4 py-8 md:px-6 md:py-10 lg:gap-10">
        {catalogBootstrapping ? (
          <TheoryCatalogPageSkeleton />
        ) : (
          <TooltipProvider delay={200}>
            <>
              <TheoryCatalogExamHero
                examQuestions={examQuestions}
                examMaxErrors={examMaxErrors}
                examMinutes={examMinutes}
                licenseLabel={activeCategory?.label ?? "B, B1"}
                questionCount={activeCategory?.questionCount ?? 0}
                ticketCount={activeCategory?.ticketCount ?? 0}
                readinessPercent={readinessPercent}
                statsPending={licenseStatsPending || !licenseReady}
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
              <p className="-mt-4 text-sm text-muted-foreground">{hint.summary}</p>

              <section className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div
                  aria-label="მართვის მოწმობის კატეგორია"
                  className="flex items-center gap-2 overflow-x-auto pb-1"
                  role="tablist"
                >
                  {categoryRows.map((category) => {
                    const selected = category.id === license;
                    return (
                      <Tooltip key={category.id}>
                        <TooltipTrigger
                          render={
                            <button
                              type="button"
                              role="tab"
                              aria-selected={selected}
                              disabled={!category.enabled}
                              onClick={() => selectLicense(category.id)}
                              className={cn(
                                "shrink-0 rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap transition duration-200",
                                selected &&
                                  "bg-primary-container text-on-primary-container shadow-sm",
                                !selected &&
                                  category.enabled &&
                                  "border border-border/70 bg-card text-muted-foreground hover:border-border hover:text-foreground",
                                !category.enabled &&
                                  "cursor-not-allowed border border-dashed border-border/50 text-muted-foreground/60",
                              )}
                            >
                              {category.shortLabel}
                              <span className="sr-only">{category.label}</span>
                            </button>
                          }
                        />
                        <TooltipContent side="bottom" className="max-w-xs text-xs">
                          {category.enabled
                            ? `${category.label} — ${category.questionCount} კითხვა`
                            : "მალე დაემატება სრული ბანკი"}
                        </TooltipContent>
                      </Tooltip>
                    );
                  })}
                </div>

                <div className="relative w-full shrink-0 lg:w-72">
                  <Filter
                    className="pointer-events-none absolute top-1/2 left-3 size-[18px] -translate-y-1/2 text-muted-foreground"
                    aria-hidden
                  />
                  <input
                    type="search"
                    value={ticketQuery}
                    onChange={(e) => setTicketQuery(e.target.value)}
                    placeholder="ფილტრი ბილეთებზე…"
                    className="w-full rounded-lg border border-border/70 bg-card py-2 pr-4 pl-9 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-secondary focus:ring-2 focus:ring-secondary/20 focus:outline-none"
                  />
                </div>
              </section>

              <section aria-labelledby="theory-tickets-heading">
                <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
                  <div className="space-y-1">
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
                      {isFetching && !isLoading ? (
                        <span className="inline-flex items-center gap-2">
                          <LoadingRow size={18} />
                          განახლება…
                        </span>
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
                  ) : tickets.length === 0 ? (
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
                  ) : isLoading ? (
                    <TheoryTicketsGridSkeleton />
                  ) : filteredTickets.length === 0 ? (
                    <p className="rounded-xl border border-border/60 bg-card px-4 py-8 text-center text-sm text-muted-foreground">
                      ამ გვერდზე ძებნას არ ემთხვევა ბილეთი. სცადე სხვა სიტყვა ან
                      გადადი შემდეგ გვერდზე.
                    </p>
                  ) : (
                    <ul className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2 lg:grid-cols-3">
                      {filteredTickets.map((quiz, index) => (
                        <li key={quiz.id} className="flex min-h-0">
                          <TheoryCatalogTicketCard
                            className="w-full"
                            quiz={quiz}
                            license={license}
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
                    ბანკი, ისტორია და პრაქტიკული ქვიზი ერთ ადგილას.
                  </p>
                </div>
                <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {THEORY_QUICK_STUDY_MODES.map((mode) => {
                    const href =
                      mode.id === "bank"
                        ? mode.href(license)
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
                          className="group flex items-center justify-between gap-4 rounded-xl border border-border/60 bg-card p-4 shadow-sm transition duration-200 hover:border-secondary/40 hover:shadow-md"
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
                              <h3 className="font-semibold text-foreground transition group-hover:text-secondary">
                                {mode.title}
                              </h3>
                              <p className="text-sm text-muted-foreground">
                                {mode.description}
                              </p>
                            </div>
                          </div>
                          <ArrowRight
                            className="size-5 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-secondary"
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
