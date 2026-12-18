"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Check, Clock, Loader2, X } from "lucide-react";

import { LoadingFallback } from "@/components/shared/loading";
import { ProfileEditModal } from "@/components/shared/profile-edit-modal";
import { buttonVariants } from "@/components/ui/button";
import {
  useQuizAttempt,
  useSaveQuizAnswer,
  useSubmitQuizAttempt,
} from "@/features/quizzes/hooks/quizzes";
import { TheoryQuestionExplanationButton } from "@/features/theory/components/theory-question-explanation-button";
import { TheoryQuestionImage } from "@/features/theory/components/theory-question-image";
import { TheoryQuestionNavBar } from "@/features/theory/components/theory-question-nav-bar";
import { useLiveDeadline } from "@/features/theory/hooks/use-live-deadline";
import { useLockedExamAnswers } from "@/features/theory/hooks/use-locked-exam-answers";
import { usePrefetchTheoryImages } from "@/features/theory/hooks/use-prefetch-theory-images";
import {
  countUnanswered,
  firstUnansweredIndex,
  isQuestionAnswered,
  nextUnansweredIndex,
} from "@/features/theory/hooks/exam-question-navigation";
import { useVisitedQuestionIndices } from "@/features/theory/hooks/use-visited-question-indices";
import type { PlayerQuestion } from "@/features/quizzes/api/quizzes";
import { THEORY_BASE_PATH } from "@/lib/learning-paths";
import { cn } from "@/lib/utils";

function questionAnswerState(question: PlayerQuestion) {
  if (!question.selectedOptionId) {
    return { revealed: false as const, isCorrect: false };
  }
  if (!question.correctOptionId) {
    return { revealed: false as const, isCorrect: false };
  }
  return {
    revealed: true as const,
    isCorrect: question.selectedOptionId === question.correctOptionId,
  };
}

function QuizPlayerInner({ attemptId }: { attemptId: string }) {
  const router = useRouter();
  const { data, isLoading, isError, error } = useQuizAttempt(attemptId);
  const saveAnswer = useSaveQuizAnswer(attemptId);
  const submitAttempt = useSubmitQuizAttempt(attemptId);
  const [index, setIndex] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const visitKey = `theory-exam-visited:${attemptId}`;
  const { isVisited } = useVisitedQuestionIndices(visitKey, index);
  const { label: timerLabel, expired, remainingMs } = useLiveDeadline(
    data?.deadlineAt,
  );

  const autoSubmittedRef = useRef(false);
  const attemptBootRef = useRef<string | null>(null);
  useEffect(() => {
    if (!expired || confirmOpen || autoSubmittedRef.current) return;
    autoSubmittedRef.current = true;
    submitAttempt.mutate(undefined, {
      onSuccess: () => {
        router.push(`${THEORY_BASE_PATH}/results/${attemptId}?page=1`);
      },
    });
  }, [attemptId, confirmOpen, expired, router, submitAttempt]);

  const questions = data?.questions ?? [];

  useEffect(() => {
    if (!data?.questions.length) return;
    if (attemptBootRef.current === attemptId) return;
    attemptBootRef.current = attemptId;
    setIndex(firstUnansweredIndex(data.questions));
  }, [attemptId, data]);

  const { isLocked, lock, unlock } = useLockedExamAnswers(data?.questions);
  const current = questions[index];
  const progress = useMemo(() => {
    if (!data) return 0;
    return Math.round((data.answeredCount / data.total) * 100);
  }, [data]);

  const prefetchImageUrls = useMemo(
    () =>
      questions
        .slice(index, Math.min(questions.length, index + 6))
        .map((question) => question.imageUrl),
    [index, questions],
  );
  usePrefetchTheoryImages(prefetchImageUrls);

  useEffect(() => {
    if (!isError || !error) return;
    const message = error instanceof Error ? error.message : String(error);
    if (!/expired|ვადა|დრო გავიდ/i.test(message)) return;
    router.replace(`${THEORY_BASE_PATH}/results/${attemptId}?page=1`);
  }, [attemptId, error, isError, router]);

  if (isLoading) {
    return (
      <div
        className="flex min-h-[50vh] items-center justify-center"
        role="status"
        aria-live="polite"
        aria-busy="true"
      >
        <LoadingFallback message="გამოცდა იტვირთება..." size={48} />
      </div>
    );
  }

  if (isError || !data || !current) {
    return (
      <p className="px-4 py-16 text-center text-sm text-destructive">
        {error instanceof Error ? error.message : "მცდელობა ვერ მოიძებნა"}
      </p>
    );
  }

  const unanswered = countUnanswered(questions);
  const firstUnanswered = firstUnansweredIndex(questions);
  const viewingAnsweredWhilePending =
    unanswered > 0 && isQuestionAnswered(current);

  const goToFirstUnanswered = () => setIndex(firstUnanswered);

  const goNext = () => {
    const next = nextUnansweredIndex(questions, index);
    if (next != null) {
      setIndex(next);
      return;
    }
    if (index < questions.length - 1) {
      setIndex((value) => value + 1);
    }
  };

  const currentState = questionAnswerState(current);
  const currentAnswerLocked =
    isLocked(current.questionId) || Boolean(current.selectedOptionId);

  const pickAnswer = (selectedOptionId: string) => {
    if (currentAnswerLocked) return;
    if (!lock(current.questionId)) return;
    saveAnswer.mutate(
      {
        questionId: current.questionId,
        selectedOptionId,
      },
      {
        onError: () => unlock(current.questionId),
        onSuccess: (attempt) => {
          const next = nextUnansweredIndex(attempt.questions, index);
          if (next == null || next === index) return;
          window.setTimeout(() => setIndex(next), 450);
        },
      },
    );
  };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-3 py-6 pb-[max(7.5rem,env(safe-area-inset-bottom))] sm:gap-6 sm:px-4 sm:py-8 sm:pb-8 md:px-6">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <div className="flex min-w-0 items-center gap-2">
            <Link
              href={THEORY_BASE_PATH}
              className={cn(
                buttonVariants({ variant: "ghost", size: "sm" }),
                "h-9 shrink-0 gap-1.5 rounded-xl px-2 text-muted-foreground hover:text-foreground",
              )}
              aria-label="უკან თეორიაზე"
            >
              <ArrowLeft className="size-4" aria-hidden />
              <span>უკან</span>
            </Link>
            <p className="min-w-0 truncate font-semibold text-foreground">
              {data.quizTitle}
            </p>
          </div>
          <div className="flex items-center gap-3 tabular-nums">
            {timerLabel ? (
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold",
                  remainingMs != null && remainingMs < 5 * 60_000
                    ? "border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400"
                    : "border-primary/25 bg-primary/10 text-primary",
                )}
              >
                <Clock className="size-3.5" aria-hidden />
                {timerLabel}
              </span>
            ) : null}
            <p className="text-muted-foreground">
              {index + 1}/{data.total}
            </p>
          </div>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>
            პასუხგაცემული: {data.answeredCount}/{data.total}
          </span>
          {saveAnswer.isPending ? (
            <span className="inline-flex items-center gap-1 font-medium text-primary animate-pulse">
              <Loader2 className="size-3 animate-spin" aria-hidden />
              ინახება…
            </span>
          ) : null}
        </p>
        {viewingAnsweredWhilePending ? (
          <button
            type="button"
            onClick={goToFirstUnanswered}
            className="w-full cursor-pointer touch-manipulation rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-3 text-left text-sm transition active:bg-amber-500/20 hover:bg-amber-500/15"
          >
            <span className="font-semibold text-amber-950 dark:text-amber-100">
              გაქვს {unanswered} უპასუხო კითხვა
            </span>
            <span className="mt-0.5 block text-xs text-amber-900/80 dark:text-amber-200/90">
              დააჭირე — გადახვედ პირველ უპასუხოზე (№
              {questions[firstUnanswered]?.sortOrder ?? firstUnanswered + 1})
            </span>
          </button>
        ) : null}
      </div>

      <div className="-mx-0.5 flex max-h-32 flex-wrap gap-1.5 overflow-y-auto overscroll-contain px-0.5 py-0.5 sm:max-h-none">
        {questions.map((question, questionIndex) => {
          const active = questionIndex === index;
          const { revealed, isCorrect } = questionAnswerState(question);
          const seen = isVisited(questionIndex);
          const pending = !isQuestionAnswered(question);
          return (
            <button
              key={question.questionId}
              type="button"
              onClick={() => setIndex(questionIndex)}
              className={cn(
                "flex size-9 min-w-9 cursor-pointer touch-manipulation items-center justify-center rounded-lg border text-xs font-semibold transition-colors active:scale-95 sm:size-8 sm:min-w-8",
                active && "ring-2 ring-primary",
                pending &&
                  !active &&
                  "border-amber-500/55 border-dashed bg-amber-500/10 text-amber-900 dark:text-amber-100",
                revealed &&
                  isCorrect &&
                  "border-emerald-500/55 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
                revealed &&
                  !isCorrect &&
                  "border-rose-500/55 bg-rose-500/15 text-rose-700 dark:text-rose-300",
                !revealed &&
                  seen &&
                  !active &&
                  "border-primary/45 bg-primary/10 text-primary",
                !revealed &&
                  !seen &&
                  !active &&
                  "border-transparent bg-muted text-muted-foreground",
                active &&
                  !revealed &&
                  "border-primary bg-primary/15 text-primary",
              )}
            >
              {question.sortOrder}
            </button>
          );
        })}
      </div>

      <div className="space-y-4 rounded-2xl border border-white/10 bg-card p-4 shadow-sm sm:p-5 md:p-6">
        <h2 className="text-base font-bold leading-snug sm:text-lg md:text-xl">
          {current.prompt}
        </h2>
        {currentState.revealed ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p
              className={cn(
                "text-sm font-semibold",
                currentState.isCorrect
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-rose-600 dark:text-rose-400",
              )}
            >
              {currentState.isCorrect ? "სწორი პასუხი" : "არასწორი პასუხი"}
            </p>
            {current.explanation?.trim() ? (
              <TheoryQuestionExplanationButton
                explanation={current.explanation}
              />
            ) : null}
          </div>
        ) : null}
        {current.imageUrl ? (
          <TheoryQuestionImage
            src={current.imageUrl}
            priority
            variant="hero"
          />
        ) : null}

        <div
          className={cn(
            "grid gap-2.5 sm:gap-2",
            currentAnswerLocked && "pointer-events-none select-none",
          )}
          role="radiogroup"
          aria-label="პასუხის ვარიანტები"
          aria-readonly={currentAnswerLocked}
        >
          {current.options.map((option) => {
            const selected = current.selectedOptionId === option.id;
            const isCorrectOption =
              currentState.revealed &&
              current.correctOptionId != null &&
              option.id === current.correctOptionId;
            const isWrongPick =
              currentState.revealed && selected && !isCorrectOption;
            const isRightPick =
              currentState.revealed && selected && isCorrectOption;
            const showCorrectHint = isCorrectOption && !selected;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-disabled={currentAnswerLocked}
                disabled={currentAnswerLocked}
                onClick={() => pickAnswer(option.id)}
                className={cn(
                  "flex w-full min-h-[3.25rem] touch-manipulation items-start gap-3.5 rounded-xl border px-4 py-3.5 text-left text-[15px] leading-snug transition-[background-color,border-color,transform] [-webkit-tap-highlight-color:transparent] sm:min-h-12 sm:gap-3 sm:py-3 sm:text-sm",
                  !currentAnswerLocked &&
                    "cursor-pointer active:scale-[0.99] active:bg-primary/10",
                  currentAnswerLocked && "cursor-default",
                  isRightPick &&
                    "border-emerald-500/45 bg-emerald-500/10 text-foreground",
                  isWrongPick &&
                    "border-rose-500/45 bg-rose-500/10 text-foreground",
                  showCorrectHint &&
                    "border-emerald-500/30 bg-emerald-500/5 text-foreground",
                  !isRightPick &&
                    !isWrongPick &&
                    !showCorrectHint &&
                    selected &&
                    !currentState.revealed &&
                    "border-primary bg-primary/10 text-foreground",
                  !isRightPick &&
                    !isWrongPick &&
                    !showCorrectHint &&
                    !selected &&
                    !currentAnswerLocked &&
                    "border-border/80 bg-background hover:border-primary/40 hover:bg-primary/5",
                  !selected &&
                    currentAnswerLocked &&
                    "border-white/10 opacity-90",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border sm:size-5",
                    isRightPick &&
                      "border-emerald-600 bg-emerald-600 text-white",
                    isWrongPick && "border-rose-600 bg-rose-600 text-white",
                    showCorrectHint && "border-emerald-500 bg-transparent",
                    !isRightPick &&
                      !isWrongPick &&
                      !showCorrectHint &&
                      selected &&
                      "border-primary bg-primary text-on-primary",
                    !isRightPick &&
                      !isWrongPick &&
                      !showCorrectHint &&
                      !selected &&
                      "border-muted-foreground/40",
                  )}
                >
                  {isRightPick ? (
                    <Check className="size-3" />
                  ) : isWrongPick ? (
                    <X className="size-3" />
                  ) : selected && !currentState.revealed ? (
                    <span className="size-2 rounded-full bg-on-primary" />
                  ) : null}
                </span>
                <span className="min-w-0 flex-1">{option.text}</span>
                {showCorrectHint ? (
                  <span className="shrink-0 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    სწორი
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border/50 bg-background/95 px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:static sm:mt-0 sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
        <div className="mx-auto max-w-3xl">
          <TheoryQuestionNavBar
            previousDisabled={index === 0}
            showNext={index < questions.length - 1}
            onPrevious={() => setIndex((value) => Math.max(0, value - 1))}
            onNext={goNext}
            onFinish={() => setConfirmOpen(true)}
            finishLabel="გამოცდის დასრულება"
            className="rounded-xl sm:rounded-2xl"
          />
        </div>
      </div>

      <ProfileEditModal
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="ტესტის დასრულება?"
        description="დასრულების შემდეგ პასუხების შეცვლა აღარ შეიძლება."
        formId="quiz-player-finish-form"
        size="sm"
        cancelLabel="გაუქმება"
        submitLabel="დადასტურება"
        isSubmitting={submitAttempt.isPending}
      >
        <form
          id="quiz-player-finish-form"
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            submitAttempt.mutate(undefined, {
              onSuccess: () => {
                setConfirmOpen(false);
                router.push(`${THEORY_BASE_PATH}/results/${attemptId}?page=1`);
              },
            });
          }}
        >
          <div
            className={cn(
              "rounded-2xl border px-4 py-4",
              unanswered > 0
                ? "border-amber-500/35 bg-amber-500/10"
                : "border-emerald-500/35 bg-emerald-500/10",
            )}
          >
            <p className="text-sm font-semibold text-foreground">
              {unanswered > 0
                ? `გაქვს ${unanswered} უპასუხო კითხვა`
                : "ყველა კითხვაზე გაცემულია პასუხი"}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              პასუხგაცემული: {data.answeredCount}/{data.total}. დადასტურების
              შემდეგ შედეგი და სწორი პასუხები გამოჩნდება.
            </p>
          </div>
        </form>
      </ProfileEditModal>
    </div>
  );
}

/** Guest და ავტორიზებული მომხმარებელი — მცდელობა `public/exam` + სტუმრის cookie-ზეა. */
export function QuizPlayer({ attemptId }: { attemptId: string }) {
  return <QuizPlayerInner attemptId={attemptId} />;
}
