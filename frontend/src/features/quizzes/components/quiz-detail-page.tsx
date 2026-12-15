"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowLeft, Check } from "lucide-react";

import { LoadingFallback } from "@/components/shared/loading";
import { Button } from "@/components/ui/button";
import { usePublishedQuiz } from "@/features/quizzes/hooks/quizzes";
import {
  DEFAULT_LICENSE_CATEGORY,
  parseLicenseCategoryId,
} from "@/features/quizzes/license-category";
import { TheoryQuestionExplanationButton } from "@/features/theory/components/theory-question-explanation-button";
import { TheoryQuestionImage } from "@/features/theory/components/theory-question-image";
import { TheoryQuestionNavBar } from "@/features/theory/components/theory-question-nav-bar";
import { usePrefetchTheoryImages } from "@/features/theory/hooks/use-prefetch-theory-images";
import { useVisitedQuestionIndices } from "@/features/theory/hooks/use-visited-question-indices";
import { THEORY_BASE_PATH } from "@/lib/learning-paths";
import { cn } from "@/lib/utils";

function QuizDetailInner({ slug }: { slug: string }) {
  const searchParams = useSearchParams();
  const license = useMemo(
    () =>
      parseLicenseCategoryId(
        searchParams.get("license"),
        DEFAULT_LICENSE_CATEGORY,
      ),
    [searchParams],
  );
  const { data: quiz, isLoading, isError, error } = usePublishedQuiz(
    slug,
    license,
  );
  const [index, setIndex] = useState(0);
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
  const testHref = `${THEORY_BASE_PATH}/${slug}/test?license=${license}`;

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-10 md:px-6">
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
          {quiz.questionCount} კითხვა · სწავლის რეჟიმი · სწორი პასუხები ჩანს
        </p>
        <p className="leading-relaxed text-muted-foreground">
          {quiz.description?.trim() || "აღწერა არ არის დამატებული."}
        </p>
        <Button
          size="sm"
          className="rounded-lg shadow-sm"
          nativeButton={false}
          render={<Link href={testHref} />}
        >
          გამოცადე შენი თავი ამ ბილეთზე
        </Button>
      </div>

      {current ? (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-1.5">
            {questions.map((question, questionIndex) => {
              const active = questionIndex === index;
              const seen = isVisited(questionIndex);
              return (
                <button
                  key={question.questionId}
                  type="button"
                  onClick={() => setIndex(questionIndex)}
                  className={cn(
                    "flex size-8 items-center justify-center rounded-lg border text-xs font-semibold transition-colors",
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

          <div className="space-y-4 rounded-2xl border border-white/10 bg-card p-5 shadow-sm">
            <p className="text-sm text-muted-foreground">
              კითხვა {current.sortOrder}/{questions.length}
            </p>
            <h2 className="text-lg font-bold leading-snug">{current.prompt}</h2>
            {current.imageUrl ? (
              <TheoryQuestionImage src={current.imageUrl} priority variant="hero" />
            ) : null}
            <div className="grid gap-2" role="list" aria-label="პასუხები სწავლაში">
              {current.options.map((option) => {
                const isCorrect =
                  current.correctOptionId != null &&
                  option.id === current.correctOptionId;
                return (
                  <div
                    key={option.id}
                    role="listitem"
                    className={cn(
                      "flex items-start gap-3 rounded-xl border px-4 py-3 text-left text-sm",
                      isCorrect
                        ? "border-emerald-500/45 bg-emerald-500/10"
                        : "border-white/10 bg-muted/20",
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
                      {isCorrect ? <Check className="size-3" aria-hidden /> : null}
                    </span>
                    <span className="min-w-0 flex-1">{option.text}</span>
                    {isCorrect ? (
                      <span className="shrink-0 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                        სწორი
                      </span>
                    ) : null}
                  </div>
                );
              })}
            </div>
            {current.explanation?.trim() ? (
              <div className="flex justify-end border-t border-border/50 pt-4">
                <TheoryQuestionExplanationButton
                  explanation={current.explanation}
                />
              </div>
            ) : null}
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

export function QuizDetailPage({ slug }: { slug: string }) {
  return <QuizDetailInner slug={slug} />;
}