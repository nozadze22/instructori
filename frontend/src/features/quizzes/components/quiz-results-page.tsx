"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef } from "react";
import { useQueryState } from "nuqs";
import {
  ArrowLeft,
  CalendarCheck,
  CheckCircle2,
  History,
  RotateCcw,
  XCircle,
} from "lucide-react";

import { Loading, LoadingFallback } from "@/components/shared/loading";
import { Button } from "@/components/ui/button";
import {
  flattenQuizResultPages,
  QUIZ_RESULT_PAGE_SIZE,
  useQuizAttemptResultInfinite,
  useQuizStudentState,
  useStartQuizAttempt,
} from "@/features/quizzes/hooks/quizzes";
import type { AttemptResultItem } from "@/features/quizzes/api/quizzes";
import { TheoryQuestionImage } from "@/features/theory/components/theory-question-image";
import { THEORY_BASE_PATH } from "@/lib/learning-paths";
import { searchParams } from "@/lib/search-params";
import { cn } from "@/lib/utils";

const OPTION_LETTERS = ["ა", "ბ", "გ", "დ"] as const;
const nuqsOpts = { history: "replace" as const, shallow: true };

function formatWhen(iso: string | null) {
  if (!iso) return null;
  try {
    return new Intl.DateTimeFormat("ka-GE", {
      weekday: "short",
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function ResultQuestionCard({ item }: { item: AttemptResultItem }) {
  return (
    <article
      className={cn(
        "space-y-4 overflow-hidden rounded-3xl border p-6 shadow-sm",
        item.isCorrect
          ? "border-emerald-500/30 bg-emerald-500/5"
          : "border-rose-500/30 bg-rose-500/5",
      )}
    >
      <div className="flex items-start gap-3">
        {item.isCorrect ? (
          <CheckCircle2 className="mt-1 size-6 shrink-0 text-emerald-500" />
        ) : (
          <XCircle className="mt-1 size-6 shrink-0 text-rose-500" />
        )}
        <div className="min-w-0 space-y-1">
          <p className="text-xs font-bold text-muted-foreground">
            კითხვა {item.sortOrder} ·{" "}
            <span
              className={
                item.isCorrect
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-rose-600 dark:text-rose-400"
              }
            >
              {item.isCorrect ? "სწორი" : "არასწორი"}
            </span>
          </p>
          <h3 className="text-lg font-extrabold leading-snug">{item.prompt}</h3>
        </div>
      </div>

      {item.imageUrl ? (
        <TheoryQuestionImage src={item.imageUrl} variant="hero" />
      ) : null}

      <ul className="grid gap-2.5">
        {item.options.map((option, optionIndex) => {
          const isSelected = option.id === item.selectedOptionId;
          const isCorrect = option.id === item.correctOptionId;
          return (
            <li
              key={option.id}
              className={cn(
                "flex items-start gap-3 rounded-2xl border px-4 py-3.5 text-sm",
                isCorrect && "border-emerald-500/40 bg-emerald-500/10",
                isSelected && !isCorrect && "border-rose-500/40 bg-rose-500/10",
                !isSelected && !isCorrect && "border-border/70 bg-card/50",
              )}
            >
              <span
                className={cn(
                  "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold",
                  isCorrect && "bg-emerald-500 text-white",
                  isSelected && !isCorrect && "bg-rose-500 text-white",
                  !isSelected && !isCorrect && "bg-muted text-muted-foreground",
                )}
              >
                {OPTION_LETTERS[optionIndex] ?? optionIndex + 1}
              </span>
              <span className="min-w-0 flex-1 leading-relaxed">
                {option.text}
                {isCorrect ? (
                  <span className="ml-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    სწორი
                  </span>
                ) : null}
                {isSelected && !isCorrect ? (
                  <span className="ml-2 text-xs font-bold text-rose-700 dark:text-rose-300">
                    შენი პასუხი
                  </span>
                ) : null}
                {isSelected && isCorrect ? (
                  <span className="ml-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    შენი პასუხი
                  </span>
                ) : null}
              </span>
            </li>
          );
        })}
      </ul>

      {item.explanation?.trim() ? (
        <p className="rounded-2xl bg-background/80 px-4 py-3 text-sm leading-relaxed text-foreground/85">
          <span className="font-bold text-foreground">განმარტება: </span>
          {item.explanation}
        </p>
      ) : null}
    </article>
  );
}

function QuizResultsInner({ attemptId }: { attemptId: string }) {
  const router = useRouter();
  const { data: studentState } = useQuizStudentState(true);
  const startAttempt = useStartQuizAttempt();
  const [urlPage, setUrlPage] = useQueryState(
    "page",
    searchParams.page.withOptions(nuqsOpts),
  );

  const {
    data,
    isLoading,
    isError,
    error,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useQuizAttemptResultInfinite(attemptId, QUIZ_RESULT_PAGE_SIZE);

  const canRetakeExam = studentState?.canStartExam === true;
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const summary = data?.pages[0];
  const items = useMemo(() => flattenQuizResultPages(data), [data]);
  const loadedPages = data?.pages.length ?? 0;
  const lastLoadedPage = data?.pages.at(-1)?.page ?? 0;
  const totalItems = summary?.itemCount ?? summary?.total ?? 0;
  const pageCount = summary?.pageCount ?? 1;

  // Deep-link catch-up: ?page=3 → fetch until that many pages are loaded.
  useEffect(() => {
    if (urlPage > loadedPages && hasNextPage && !isFetchingNextPage) {
      void fetchNextPage();
    }
  }, [urlPage, loadedPages, hasNextPage, isFetchingNextPage, fetchNextPage]);

  // Only bump URL forward when scroll loads more — never reset down to page 1.
  useEffect(() => {
    if (lastLoadedPage > urlPage) {
      void setUrlPage(lastLoadedPage);
    }
  }, [lastLoadedPage, urlPage, setUrlPage]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasNextPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry?.isIntersecting && hasNextPage && !isFetchingNextPage) {
          void fetchNextPage();
        }
      },
      { rootMargin: "120px 0px", threshold: 0.1 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  if (isLoading) {
    return <LoadingFallback message="შედეგი იტვირთება..." />;
  }

  if (isError || !summary) {
    return (
      <p className="px-4 py-16 text-center text-sm text-destructive">
        {error instanceof Error ? error.message : "შედეგი ვერ მოიძებნა"}
      </p>
    );
  }

  const score = Math.round(summary.scorePercent);
  const finishedLabel = formatWhen(summary.completedAt);
  const passed = summary.passed === true;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-b from-sky-50/70 via-background to-background dark:from-sky-950/15">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-10 pb-28 md:px-8 md:py-12">
        <Button
          variant="ghost"
          className="w-fit cursor-pointer gap-2 rounded-xl"
          nativeButton={false}
          render={<Link href={`${THEORY_BASE_PATH}#exam`} />}
        >
          <ArrowLeft className="size-4" />
          თეორია
        </Button>

        <div className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-sky-50 via-card to-primary/10 p-8 text-center shadow-[0_24px_60px_-28px_rgba(2,132,199,0.55)] dark:from-sky-950/30">
          <p className="text-sm font-semibold text-muted-foreground">
            {summary.quizTitle}
          </p>
          <p
            className={cn(
              "mt-2 text-lg font-bold",
              passed
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-rose-600 dark:text-rose-400",
            )}
          >
            {passed ? "ჩაბარებული" : "ჩაუვარდა"}
          </p>
          <p className="mt-2 text-6xl font-extrabold text-primary tabular-nums md:text-7xl">
            {score}%
          </p>
          <p className="mt-3 text-base text-muted-foreground">
            სწორი:{" "}
            <strong className="text-emerald-600 dark:text-emerald-400">
              {summary.correctCount}
            </strong>{" "}
            · არასწორი:{" "}
            <strong className="text-rose-600 dark:text-rose-400">
              {summary.incorrectCount}
            </strong>{" "}
            · სულ {summary.total}
          </p>
          {finishedLabel ? (
            <p className="mt-4 inline-flex items-center justify-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-sm font-medium text-foreground">
              <CalendarCheck className="size-4 text-emerald-600" />
              <span>
                <span className="text-muted-foreground">გავლილია: </span>
                {finishedLabel}
              </span>
            </p>
          ) : null}
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {canRetakeExam ? (
              <Button
                size="lg"
                className="cursor-pointer gap-2 rounded-xl font-bold shadow-lg shadow-primary/25"
                disabled={startAttempt.isPending}
                onClick={() =>
                  startAttempt.mutate(undefined, {
                    onSuccess: (attempt) => {
                      router.push(
                        `${THEORY_BASE_PATH}/exam/attempt/${attempt.attemptId}`,
                      );
                    },
                  })
                }
              >
                <RotateCcw className="size-4" />
                {startAttempt.isPending ? "იწყება..." : "თავიდან გავლა"}
              </Button>
            ) : null}
            <Button
              variant="outline"
              size="lg"
              className="cursor-pointer gap-2 rounded-xl"
              nativeButton={false}
              render={<Link href="/profile#profile-quiz-history" />}
            >
              <History className="size-4" />
              ისტორია
            </Button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
          <p>
            ნაჩვენებია {items.length} / {totalItems} კითხვა
          </p>
          <p className="tabular-nums">
            გვერდი {Math.max(1, lastLoadedPage)}/{pageCount}
          </p>
        </div>

        <ul className="space-y-5">
          {items.map((item) => (
            <li key={item.questionId}>
              <ResultQuestionCard item={item} />
            </li>
          ))}
        </ul>

        {hasNextPage ? (
          <div ref={sentinelRef} className="flex flex-col items-center gap-3 py-6">
            {isFetchingNextPage ? (
              <>
                <Loading size={28} />
                <p className="text-xs text-muted-foreground">
                  მეტი კითხვა იტვირთება…
                </p>
              </>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-xl"
                onClick={() => void fetchNextPage()}
              >
                მეტი კითხვა
              </Button>
            )}
          </div>
        ) : totalItems > 0 ? (
          <p className="pb-2 text-center text-sm text-muted-foreground">
            ყველა კითხვა ნაჩვენებია
          </p>
        ) : null}

        <div className="fixed inset-x-0 bottom-0 z-10 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 sm:px-4">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 overflow-hidden rounded-2xl border border-primary/25 bg-card/95 px-4 py-3 shadow-[0_20px_50px_-18px_rgba(2,132,199,0.45)] backdrop-blur sm:rounded-3xl sm:px-5 sm:py-3.5">
            <div className="min-w-0 text-left">
              <p className="text-[10px] font-bold tracking-[0.14em] text-primary uppercase sm:text-xs">
                საბოლოო ქულა
              </p>
              {finishedLabel ? (
                <p className="truncate text-xs text-muted-foreground">
                  {finishedLabel}
                </p>
              ) : null}
            </div>
            <p className="shrink-0 text-3xl font-extrabold text-primary tabular-nums sm:text-4xl">
              {score}%
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function QuizResultsPage({ attemptId }: { attemptId: string }) {
  return <QuizResultsInner attemptId={attemptId} />;
}
