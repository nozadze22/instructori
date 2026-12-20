"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Dices,
  Layers,
  Search,
} from "lucide-react";

import { LoadingFallback } from "@/components/shared/loading";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  normalizeStudyLicense,
  parseLicenseCategoryId,
} from "@/features/quizzes/license-category";
import {
  fetchTheoryBankQuestions,
  type TheoryBankPage,
} from "@/features/theory/api/theory-bank";
import {
  theoryBankQuestionsQueryKey,
  useTheoryBankQuestions,
  useTheoryBankSummary,
  useTheoryBankTopics,
} from "@/features/theory/hooks/theory-bank";
import { useHorizontalSwipeNav } from "@/features/theory/hooks/use-horizontal-swipe-nav";
import { TheoryQuestionImage } from "@/features/theory/components/theory-question-image";
import { usePrefetchTheoryImages } from "@/features/theory/hooks/use-prefetch-theory-images";
import { THEORY_BASE_PATH } from "@/lib/learning-paths";
import { cn } from "@/lib/utils";

const OPTION_LETTERS = ["ა", "ბ", "გ", "დ"] as const;
const STUDY_PER_PAGE = 1;

export function TheoryStudyPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const license = normalizeStudyLicense(
    parseLicenseCategoryId(searchParams.get("license")),
  );

  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const ticketParam = searchParams.get("ticket");
  const ticketNumber =
    ticketParam != null && ticketParam !== ""
      ? Number(ticketParam)
      : null;
  const ticketFilter = Number.isFinite(ticketNumber) ? ticketNumber : null;

  const [idQuery, setIdQuery] = useState("");
  const random = searchParams.get("random") === "1";
  const cacheKey = searchParams.get("seed") ?? "";
  const sourceIdParam = searchParams.get("sourceId")?.trim() || undefined;

  const questionQuery = useMemo(
    () => ({
      license,
      page,
      perPage: STUDY_PER_PAGE,
      ticketNumber: ticketFilter,
      sourceId: sourceIdParam,
      random,
      cacheKey: cacheKey || undefined,
    }),
    [
      license,
      page,
      ticketFilter,
      sourceIdParam,
      random,
      cacheKey,
    ],
  );

  const { data: summary } = useTheoryBankSummary(license);
  const { data: topics = [] } = useTheoryBankTopics(license);
  const {
    data: pageData,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useTheoryBankQuestions(questionQuery, true);

  const current = pageData?.items[0];
  const showInitialLoad = isLoading && !current;

  const replaceParams = useCallback(
    (patch: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(patch)) {
        if (value == null || value === "") params.delete(key);
        else params.set(key, value);
      }
      router.replace(`/theory/study?${params.toString()}`, { scroll: false });
    },
    [router, searchParams],
  );

  const total = pageData?.total ?? summary?.totalQuestions ?? 0;
  const pageCount =
    pageData?.pageCount ??
    (total > 0
      ? Math.max(1, Math.ceil(total / STUDY_PER_PAGE))
      : (summary?.pageCount ?? 1));

  const topicLabel = useMemo(() => {
    if (ticketFilter == null) return "ყველა თემა";
    const t = topics.find((row) => row.ticketNumber === ticketFilter);
    return t ? `${t.ticketNumber}. ${t.title}` : `ბილეთი №${ticketFilter}`;
  }, [ticketFilter, topics]);

  const paginationWindow = useMemo(() => {
    const win = 5;
    let start = Math.max(1, page - 2);
    const end = Math.min(pageCount, start + win - 1);
    start = Math.max(1, end - win + 1);
    const nums: number[] = [];
    for (let i = start; i <= end; i += 1) nums.push(i);
    return nums;
  }, [page, pageCount]);

  const goToPage = useCallback(
    (target: number) => {
      if (target < 1 || target > pageCount) return;
      if (target === page) return;
      if (random) {
        replaceParams({
          page: String(target),
          random: "1",
          seed: String(Date.now()),
        });
        return;
      }
      replaceParams({ page: String(target), random: null, seed: null });
    },
    [page, pageCount, random, replaceParams],
  );

  const goRelative = useCallback(
    (delta: number) => goToPage(page + delta),
    [goToPage, page],
  );

  useEffect(() => {
    const neighbors = [page - 1, page + 1, page + 2].filter(
      (p) => p >= 1 && p <= pageCount,
    );
    for (const neighborPage of neighbors) {
      const neighborQuery = { ...questionQuery, page: neighborPage };
      void queryClient
        .prefetchQuery({
          queryKey: theoryBankQuestionsQueryKey(neighborQuery),
          queryFn: () => fetchTheoryBankQuestions(neighborQuery),
          staleTime: 60_000,
        })
        .then(() => {
          const cached = queryClient.getQueryData<TheoryBankPage>(
            theoryBankQuestionsQueryKey(neighborQuery),
          );
          const imageUrl = cached?.items[0]?.imageUrl;
          if (imageUrl) {
            const img = new window.Image();
            img.decoding = "async";
            img.src = imageUrl;
          }
        });
    }
  }, [page, pageCount, questionQuery, queryClient]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (event.key === "ArrowLeft") goRelative(-1);
      if (event.key === "ArrowRight") goRelative(1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goRelative]);

  usePrefetchTheoryImages(
    useMemo(
      () => (current?.imageUrl ? [current.imageUrl] : []),
      [current],
    ),
  );

  const swipe = useHorizontalSwipeNav({
    enabled: pageCount > 1,
    onPrev: () => goRelative(-1),
    onNext: () => goRelative(1),
  });

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-6 md:flex-row md:px-6 md:py-8">
        <aside className="w-full shrink-0 space-y-4 md:w-72 lg:w-80">
          <Button variant="ghost" size="sm" render={<Link href={THEORY_BASE_PATH} />}>
            <ArrowLeft className="size-4" />
            თეორია
          </Button>
          <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-sm">
            <p className="text-xs font-bold text-primary uppercase">
              კატეგორია {summary ? license : "…"}
            </p>
            <p className="mt-1 text-sm font-semibold text-foreground">
              სულ კითხვები:{" "}
              <span className="tabular-nums text-primary">{total}</span>
            </p>
          </div>
          <nav className="max-h-[min(60vh,520px)] overflow-y-auto rounded-2xl border border-border/70 bg-card p-2">
            <button
              type="button"
              onClick={() =>
                replaceParams({ ticket: null, page: "1", random: null })
              }
              className={cn(
                "mb-1 w-full rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition",
                ticketFilter == null
                  ? "bg-emerald-500/15 text-emerald-800 dark:text-emerald-200"
                  : "hover:bg-muted",
              )}
            >
              ყველა თემა
            </button>
            <ul className="space-y-0.5">
              {topics.map((topic) => (
                <li key={topic.ticketNumber}>
                  <button
                    type="button"
                    onClick={() =>
                      replaceParams({
                        ticket: String(topic.ticketNumber),
                        page: "1",
                        random: null,
                      })
                    }
                    className={cn(
                      "w-full rounded-xl px-3 py-2 text-left text-xs leading-snug transition",
                      ticketFilter === topic.ticketNumber
                        ? "bg-primary/12 font-semibold text-primary"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    <span className="font-bold text-foreground">
                      {topic.ticketNumber}.
                    </span>{" "}
                    {topic.title}{" "}
                    <span className="text-[10px] text-muted-foreground">
                      ({topic.questionCount})
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        <div className="min-w-0 flex-1 space-y-4">
          <div className="overflow-hidden rounded-2xl border border-primary/15 bg-gradient-to-br from-primary/[0.07] via-card to-card shadow-[0_12px_40px_-28px_rgba(2,132,199,0.55)]">
            <div className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:gap-3 sm:p-3.5">
              <div className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl border border-primary/10 bg-background/80 px-3 py-2.5 backdrop-blur-sm">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary">
                  <Layers className="size-4" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="text-[0.65rem] font-bold tracking-[0.14em] text-primary/80 uppercase">
                    თემა
                  </p>
                  <p className="truncate text-sm font-semibold text-foreground">
                    {topicLabel}
                  </p>
                </div>
              </div>

              <form
                className="flex min-w-0 flex-1 items-center gap-2 sm:max-w-xs"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!idQuery.trim()) return;
                  replaceParams({
                    sourceId: idQuery.trim(),
                    page: "1",
                    random: null,
                  });
                }}
              >
                <div className="relative min-w-0 flex-1">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden
                  />
                  <Input
                    value={idQuery}
                    onChange={(e) => setIdQuery(e.target.value)}
                    placeholder="ბილეთის ნომერი / ID…"
                    className="h-10 rounded-xl border-primary/15 bg-background/90 pl-9 text-sm shadow-sm focus-visible:border-primary/40 focus-visible:ring-primary/20"
                  />
                </div>
                <Button
                  type="submit"
                  size="icon"
                  variant="outline"
                  className="size-10 shrink-0 rounded-xl border-primary/20 bg-background shadow-sm hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
                  aria-label="ძებნა"
                >
                  <Search className="size-4" />
                </Button>
              </form>

              <Button
                type="button"
                className="h-10 shrink-0 cursor-pointer gap-2 rounded-xl px-4 font-semibold shadow-md shadow-primary/20 transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/25"
                onClick={() => {
                  replaceParams({
                    random: "1",
                    page: "1",
                    seed: String(Date.now()),
                    ticket: null,
                    sourceId: null,
                  });
                }}
              >
                <Dices className="size-4" />
                შემთხვევითი
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-border/60 bg-muted/30 px-3 py-2.5">
            <Button
              type="button"
              size="icon-sm"
              variant="outline"
              className="rounded-lg"
              disabled={page <= 1}
              onClick={() => goRelative(-1)}
            >
              <ChevronLeft className="size-4" />
            </Button>
            {paginationWindow.map((n) => (
              <Button
                key={n}
                type="button"
                size="sm"
                variant={n === page ? "default" : "ghost"}
                className={cn(
                  "min-w-9 rounded-lg tabular-nums",
                  n === page && "shadow-sm shadow-primary/25",
                )}
                onClick={() => goToPage(n)}
              >
                {n}
              </Button>
            ))}
            <Button
              type="button"
              size="icon-sm"
              variant="outline"
              className="rounded-lg"
              disabled={page >= pageCount}
              onClick={() => goRelative(1)}
            >
              <ChevronRight className="size-4" />
            </Button>
            <span className="ml-1.5 text-xs font-medium text-muted-foreground tabular-nums sm:text-sm">
              {page} / {pageCount}
            </span>
          </div>
          <p className="text-center text-[11px] text-muted-foreground md:hidden">
            სვაიპი მარჯვნივ/მარცხნივ — შემდეგი / წინა კითხვა
          </p>

          <button
            type="button"
            className="w-full cursor-pointer rounded-2xl border border-dashed border-primary/25 bg-primary/5 px-4 py-3 text-sm font-medium text-primary transition hover:bg-primary/10"
            onClick={() => {
              replaceParams({
                random: "1",
                page: "1",
                seed: String(Date.now()),
                ticket: null,
                sourceId: null,
              });
            }}
          >
            <Dices className="mr-2 inline size-4" aria-hidden />
            შემთხვევითი კითხვები — დააჭირე კამათელს
          </button>

          {showInitialLoad ? (
            <LoadingFallback message="კითხვა იტვირთება..." />
          ) : isError ? (
            <p className="text-sm text-destructive">
              {error instanceof Error ? error.message : "შეცდომა"}{" "}
              <button
                type="button"
                className="underline"
                onClick={() => void refetch()}
              >
                ხელახლა
              </button>
            </p>
          ) : !current ? (
            <p className="rounded-2xl border border-dashed px-4 py-12 text-center text-sm text-muted-foreground">
              კითხვები ჯერ არ არის. დააიმპორტე SA ბანკი (≈898) admin/scripts-ით.
            </p>
          ) : (
            <div
              className={cn(
                "touch-pan-y transition duration-200 ease-out",
                isFetching && current && "opacity-85",
              )}
              onTouchStart={swipe.onTouchStart}
              onTouchEnd={swipe.onTouchEnd}
              onTouchCancel={swipe.onTouchCancel}
            >
              {isFetching && current ? (
                <p className="mb-2 text-center text-[11px] font-medium text-primary animate-pulse">
                  იტვირთება…
                </p>
              ) : null}
              <QuestionCard question={current} />
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

function QuestionCard({
  question,
}: {
  question: import("@/features/theory/api/theory-bank").TheoryBankQuestion;
}) {
  return (
    <article className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-md">
      {question.imageUrl ? (
        <TheoryQuestionImage
          src={question.imageUrl}
          sourceId={question.sourceId}
          priority
          variant="hero"
          className="rounded-none border-0"
        />
      ) : null}
      <hgroup className="border-b border-border/60 bg-slate-900 px-5 py-4 text-white dark:bg-slate-950">
        <p className="text-xs text-slate-300">
          ბილეთი №{question.ticketNumber} · კითხვა {question.sortOrder}
          {question.sourceId ? ` · ${question.sourceId}` : ""}
        </p>
        <h2 className="mt-2 text-base font-bold leading-snug md:text-lg">
          {question.prompt}
        </h2>
      </hgroup>
      <div className="space-y-2 p-4 md:p-5">
        {question.options.map((option, index) => {
          const isCorrect =
            question.correctOptionId != null &&
            option.id === question.correctOptionId;
          return (
            <div
              key={option.id}
              className={cn(
                "flex gap-3 rounded-xl border px-4 py-3 text-sm",
                isCorrect
                  ? "border-emerald-500/40 bg-emerald-500/10"
                  : "border-border/60 bg-muted/20",
              )}
            >
              <span
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold",
                  isCorrect
                    ? "bg-emerald-600 text-white"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {OPTION_LETTERS[index] ?? index + 1}
              </span>
              <span className="leading-relaxed">{option.text}</span>
            </div>
          );
        })}
        {question.explanation?.trim() ? (
          <p className="rounded-xl bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
            <span className="font-semibold text-foreground">განმარტება: </span>
            {question.explanation}
          </p>
        ) : null}
      </div>
    </article>
  );
}
