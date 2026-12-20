"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { ArrowLeft, Check } from "lucide-react";

import { LoadingFallback } from "@/components/shared/loading";
import { Button } from "@/components/ui/button";
import { usePublishedQuiz } from "@/features/quizzes/hooks/quizzes";
import {
  DEFAULT_LICENSE_CATEGORY,
  normalizeStudyLicense,
  parseLicenseCategoryId,
} from "@/features/quizzes/license-category";
import { TheoryQuestionExplanationButton } from "@/features/theory/components/theory-question-explanation-button";
import { TheoryQuestionImage } from "@/features/theory/components/theory-question-image";
import { TheoryQuestionNavBar } from "@/features/theory/components/theory-question-nav-bar";
import { useHorizontalSwipeNav } from "@/features/theory/hooks/use-horizontal-swipe-nav";
import { usePrefetchTheoryImages } from "@/features/theory/hooks/use-prefetch-theory-images";
import { useScrollToTopOnQuestionChange } from "@/features/theory/hooks/use-scroll-to-top-on-question-change";
import { useVisitedQuestionIndices } from "@/features/theory/hooks/use-visited-question-indices";
import { THEORY_BASE_PATH } from "@/lib/learning-paths";
import { cn } from "@/lib/utils";

function QuizDetailInner({ slug }: { slug: string }) {
  const searchParams = useSearchParams();
  const license = useMemo(
    () =>
      normalizeStudyLicense(
        parseLicenseCategoryId(
          searchParams.get("license"),
          DEFAULT_LICENSE_CATEGORY,
        ),
      ),
    [searchParams],
  );
  const { data: quiz, isLoading, isError, error } = usePublishedQuiz(
    slug,
    license,
  );
  const [index, setIndex] = useState(0);
  useScrollToTopOnQuestionChange(index);
  const visitKey = `theory-ticket-visited:${license}:${slug}`;
  const { isVisited } = useVisitedQuestionIndices(visitKey, index);
  const prefetchImageUrls = useMemo(
    () =>
      (quiz?.questions ?? [])
        .slice(index, Math.min(quiz?.questions?.length ?? 0, index + 5))
        .map((question) => question.imageUrl),
    [index, quiz?.questions],
  );
  usePrefetchTheoryImages(prefetchImageUrls);

  const questions = quiz?.questions ?? [];
  const goRelative = useCallback(
    (delta: number) => {
      setIndex((value) =>
        Math.min(Math.max(0, value + delta), Math.max(0, questions.length - 1)),
      );
    },
    [questions.length],
  );
  const swipe = useHorizontalSwipeNav({
    enabled: questions.length > 1,
    onPrev: () => goRelative(-1),
    onNext: () => goRelative(1),
  });

  if (isLoading) {
    return <LoadingFallback message="იტვირთება..." />;
  }

  if (isError || !quiz) {
    return (
      <p className="px-4 py-16 text-center text-sm text-destructive">
        {error instanceof Error ? error.message : "ვიქტორინა ვერ მოიძებნა"}
      </p>
    );
  }

  const current = questions[index];
  const backHref = `${THEORY_BASE_PATH}?license=${license}`;
  const testHref = `${THEORY_BASE_PATH}/${slug}/test?license=${license}`;
  const description = quiz.description?.trim() ?? "";

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col px-3 pb-[max(5.75rem,calc(env(safe-area-inset-bottom)+4.75rem))] pt-3 sm:px-4 sm:pb-10 sm:pt-8 md:px-6">
      <Button
        variant="ghost"
        size="sm"
        className="-ml-1 mb-2 h-8 w-fit gap-1.5 px-2 text-xs sm:mb-4 sm:h-9 sm:text-sm"
        nativeButton={false}
        render={<Link href={backHref} />}
      >
        <ArrowLeft className="size-3.5 sm:size-4" />
        ბილეთებში
      </Button>

      <header className="mb-3 rounded-xl border border-border/60 bg-card p-3 shadow-sm sm:mb-5 sm:rounded-2xl sm:p-6">
        <p className="text-[10px] font-semibold tracking-wide text-primary uppercase sm:text-xs sm:normal-case sm:tracking-normal">
          კატეგორია {license} · ბილეთი №{slug}
        </p>
        <h1 className="mt-1 text-base leading-snug font-bold tracking-tight text-foreground sm:mt-2 sm:text-3xl sm:font-extrabold">
          {quiz.title}
        </h1>
        <p className="mt-1 text-[11px] text-muted-foreground sm:mt-2 sm:text-sm">
          {quiz.questionCount} კითხვა · სწავლა · სწორი პასუხები ჩანს
        </p>
        {description ? (
          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground sm:mt-3 sm:line-clamp-none sm:text-base">
            {description}
          </p>
        ) : null}
        <Button
          size="sm"
          className="mt-2.5 h-9 w-full rounded-lg text-sm shadow-sm sm:mt-4 sm:h-9 sm:w-auto"
          nativeButton={false}
          render={<Link href={testHref} />}
        >
          <span className="sm:hidden">გამოცადე შენი თავი</span>
          <span className="hidden sm:inline">გამოცადე შენი თავი ამ ბილეთზე</span>
        </Button>
      </header>

      {current ? (
        <>
          <div className="sticky top-16 z-20 -mx-3 mb-3 border-y border-border/50 bg-background/95 px-3 py-2 backdrop-blur-md sm:static sm:mx-0 sm:mb-5 sm:border-0 sm:bg-transparent sm:px-0 sm:py-0 sm:backdrop-blur-none">
            <div
              className="grid grid-cols-10 gap-1 sm:flex sm:flex-wrap sm:gap-1.5"
              role="tablist"
              aria-label="კითხვების ნომრები"
            >
              {questions.map((question, questionIndex) => {
                const active = questionIndex === index;
                const seen = isVisited(questionIndex);
                return (
                  <button
                    key={question.questionId}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setIndex(questionIndex)}
                    className={cn(
                      "flex aspect-square items-center justify-center rounded-md border text-[11px] font-semibold transition-colors sm:size-8 sm:rounded-lg sm:text-xs",
                      active &&
                        "border-primary bg-primary/15 text-primary ring-2 ring-primary",
                      !active &&
                        seen &&
                        "border-primary/55 bg-primary/10 text-primary",
                      !active &&
                        !seen &&
                        "border-transparent bg-muted text-muted-foreground",
                    )}
                  >
                    {question.sortOrder}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className="space-y-3 sm:space-y-5"
            {...swipe}
          >
            <div className="space-y-3 rounded-xl border border-border/60 bg-card p-3.5 shadow-sm sm:space-y-4 sm:rounded-2xl sm:p-5">
              <p className="text-[11px] font-medium text-muted-foreground tabular-nums sm:text-sm">
                კითხვა {current.sortOrder}/{questions.length}
              </p>
              <h2 className="text-[15px] leading-snug font-bold sm:text-lg">
                {current.prompt}
              </h2>
              {current.imageUrl ? (
                <TheoryQuestionImage
                  src={current.imageUrl}
                  priority
                  variant="hero"
                />
              ) : null}
              <div
                className="grid gap-1.5 sm:gap-2"
                role="list"
                aria-label="პასუხები სწავლაში"
              >
                {current.options.map((option) => {
                  const isCorrect =
                    current.correctOptionId != null &&
                    option.id === current.correctOptionId;
                  return (
                    <div
                      key={option.id}
                      role="listitem"
                      className={cn(
                        "flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left text-sm sm:gap-3 sm:px-4 sm:py-3",
                        isCorrect
                          ? "border-emerald-500/45 bg-emerald-500/10"
                          : "border-border/60 bg-muted/20",
                      )}
                    >
                      <span
                        className={cn(
                          "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border",
                          isCorrect
                            ? "border-emerald-600 bg-emerald-600 text-white"
                            : "border-muted-foreground/40",
                        )}
                      >
                        {isCorrect ? (
                          <Check className="size-3" aria-hidden />
                        ) : null}
                      </span>
                      <span className="min-w-0 flex-1 text-[13px] leading-snug sm:text-sm">
                        {option.text}
                      </span>
                      {isCorrect ? (
                        <span className="shrink-0 text-[10px] font-semibold text-emerald-600 sm:text-xs dark:text-emerald-400">
                          სწორი
                        </span>
                      ) : null}
                    </div>
                  );
                })}
              </div>
              {current.explanation?.trim() ? (
                <div className="flex justify-end border-t border-border/50 pt-3 sm:pt-4">
                  <TheoryQuestionExplanationButton
                    explanation={current.explanation}
                  />
                </div>
              ) : null}
            </div>
          </div>

          <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border/50 bg-background/95 px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:static sm:mt-5 sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
            <div className="mx-auto max-w-2xl">
              <TheoryQuestionNavBar
                previousDisabled={index === 0}
                showNext={index < questions.length - 1}
                onPrevious={() => goRelative(-1)}
                onNext={() => goRelative(1)}
                nextLabel="შემდეგი"
                className="rounded-xl sm:rounded-2xl"
              />
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}

export function QuizDetailPage({ slug }: { slug: string }) {
  return <QuizDetailInner slug={slug} />;
}
