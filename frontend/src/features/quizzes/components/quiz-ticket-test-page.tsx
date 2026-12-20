"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowLeft, Check, X } from "lucide-react";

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
import { usePrefetchTheoryImages } from "@/features/theory/hooks/use-prefetch-theory-images";
import { useScrollToTopOnQuestionChange } from "@/features/theory/hooks/use-scroll-to-top-on-question-change";
import { useVisitedQuestionIndices } from "@/features/theory/hooks/use-visited-question-indices";
import { THEORY_BASE_PATH } from "@/lib/learning-paths";
import { cn } from "@/lib/utils";

function QuizTicketTestInner({ slug }: { slug: string }) {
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
  const [selections, setSelections] = useState<Record<string, string>>({});
  const visitKey = `theory-ticket-test:${license}:${slug}`;
  const { isVisited } = useVisitedQuestionIndices(visitKey, index);
  const prefetchImageUrls = useMemo(
    () =>
      (quiz?.questions ?? [])
        .slice(index, Math.min(quiz?.questions?.length ?? 0, index + 5))
        .map((question) => question.imageUrl),
    [index, quiz?.questions],
  );
  usePrefetchTheoryImages(prefetchImageUrls);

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

  const questions = quiz.questions ?? [];
  const current = questions[index];
  const backHref = `${THEORY_BASE_PATH}?license=${license}`;
  const studyHref = `${THEORY_BASE_PATH}/${slug}?license=${license}`;

  const selectedOptionId = current
    ? selections[current.questionId]
    : undefined;
  const revealed = Boolean(selectedOptionId);
  const answerCorrect =
    revealed &&
    selectedOptionId != null &&
    current?.correctOptionId != null &&
    selectedOptionId === current.correctOptionId;

  const pickAnswer = (optionId: string) => {
    if (!current || selections[current.questionId]) return;
    setSelections((prev) => ({
      ...prev,
      [current.questionId]: optionId,
    }));
  };

  const answeredCount = Object.keys(selections).length;

  return (
    <div className="mx-auto max-w-2xl space-y-5 px-3 py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:space-y-6 sm:px-4 sm:py-10 md:px-6">
      <Button variant="ghost" render={<Link href={backHref} />}>
        <ArrowLeft className="size-4" />
        ბილეთებში დაბრუნება
      </Button>

      <div className="space-y-3 rounded-2xl border border-white/10 bg-card p-6 shadow-sm">
        <p className="text-xs font-semibold text-primary">
          კატეგორია {license} · ბილეთი №{slug}
        </p>
        <h1 className="text-3xl font-extrabold tracking-tight">{quiz.title}</h1>
        <p className="text-sm text-muted-foreground">
          {quiz.questionCount} კითხვა · გამოცადე შენი თავი · პასუხის შემდეგ იხილავ
          სწორს
        </p>
        <p className="text-sm text-muted-foreground tabular-nums">
          უპასუხო: {Math.max(0, questions.length - answeredCount)} /{" "}
          {questions.length}
        </p>
        <Button
          variant="outline"
          size="sm"
          className="rounded-lg"
          nativeButton={false}
          render={<Link href={studyHref} />}
        >
          სწავლის რეჟიმში გადასვლა
        </Button>
      </div>

      {current ? (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-1.5">
            {questions.map((question, questionIndex) => {
              const active = questionIndex === index;
              const seen = isVisited(questionIndex);
              const answered = Boolean(selections[question.questionId]);
              return (
                <button
                  key={question.questionId}
                  type="button"
                  onClick={() => setIndex(questionIndex)}
                  className={cn(
                    "flex size-9 min-w-9 cursor-pointer touch-manipulation items-center justify-center rounded-lg border text-xs font-semibold transition-colors active:scale-95 sm:size-8 sm:min-w-8",
                    active &&
                      "border-primary bg-primary/15 text-primary ring-2 ring-primary",
                    !active &&
                      answered &&
                      "border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
                    !active &&
                      seen &&
                      !answered &&
                      "border-primary/55 bg-primary/10 text-primary",
                    !active &&
                      !seen &&
                      !answered &&
                      "border-transparent bg-muted text-muted-foreground",
                  )}
                >
                  {question.sortOrder}
                </button>
              );
            })}
          </div>

          <div className="space-y-4 rounded-2xl border border-white/10 bg-card p-4 shadow-sm sm:p-5">
            <p className="text-sm text-muted-foreground">
              კითხვა {current.sortOrder}/{questions.length}
            </p>
            <h2 className="text-lg font-bold leading-snug">{current.prompt}</h2>
            {revealed ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p
                  className={cn(
                    "text-sm font-semibold",
                    answerCorrect
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-rose-600 dark:text-rose-400",
                  )}
                >
                  {answerCorrect ? "სწორი პასუხი" : "არასწორი პასუხი"}
                </p>
                {current.explanation?.trim() ? (
                  <TheoryQuestionExplanationButton
                    explanation={current.explanation}
                  />
                ) : null}
              </div>
            ) : null}
            {current.imageUrl ? (
              <TheoryQuestionImage src={current.imageUrl} priority variant="hero" />
            ) : null}
            <div
              className={cn(
                "grid gap-2.5 sm:gap-2",
                revealed && "pointer-events-none select-none",
              )}
              role="radiogroup"
              aria-label="პასუხის ვარიანტები"
              aria-readonly={revealed}
            >
              {current.options.map((option) => {
                const selected = selectedOptionId === option.id;
                const isCorrectOption =
                  revealed &&
                  current.correctOptionId != null &&
                  option.id === current.correctOptionId;
                const isWrongPick = revealed && selected && !isCorrectOption;
                const isRightPick = revealed && selected && isCorrectOption;
                const showCorrectHint = isCorrectOption && !selected;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-disabled={revealed}
                    disabled={revealed}
                    onClick={() => pickAnswer(option.id)}
                    className={cn(
                      "flex w-full min-h-[3.25rem] touch-manipulation items-start gap-3.5 rounded-xl border px-4 py-3.5 text-left text-[15px] leading-snug transition-[background-color,border-color,transform] [-webkit-tap-highlight-color:transparent] sm:min-h-12 sm:gap-3 sm:py-3 sm:text-sm",
                      !revealed &&
                        "cursor-pointer active:scale-[0.99] active:bg-primary/10",
                      revealed && "cursor-default",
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
                        !revealed &&
                        "border-primary bg-primary/10 text-foreground",
                      !isRightPick &&
                        !isWrongPick &&
                        !showCorrectHint &&
                        !selected &&
                        !revealed &&
                        "border-border/80 bg-background hover:border-primary/40 hover:bg-primary/5",
                      !selected &&
                        revealed &&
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
                          !revealed &&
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
                      ) : selected && !revealed ? (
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

          <TheoryQuestionNavBar
            previousDisabled={index === 0}
            showNext={index < questions.length - 1}
            onPrevious={() => setIndex((value) => Math.max(0, value - 1))}
            onNext={() =>
              setIndex((value) => Math.min(questions.length - 1, value + 1))
            }
            nextLabel="შემდეგი კითხვა"
          />
        </div>
      ) : null}
    </div>
  );
}

export function QuizTicketTestPage({ slug }: { slug: string }) {
  return <QuizTicketTestInner slug={slug} />;
}