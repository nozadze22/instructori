"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, Play } from "lucide-react";

import { LoadingFallback } from "@/components/shared/loading";
import { Button } from "@/components/ui/button";
import { useGetMe } from "@/features/auth/login/hooks/login";
import {
  usePublishedQuiz,
  useStartQuizAttempt,
} from "@/features/quizzes/hooks/quizzes";
import { cn } from "@/lib/utils";

export function QuizDetailPage({ slug }: { slug: string }) {
  const router = useRouter();
  const { data: me, isPending: meLoading } = useGetMe();
  const { data: quiz, isLoading, isError, error } = usePublishedQuiz(slug);
  const startAttempt = useStartQuizAttempt();
  const [index, setIndex] = useState(0);

  if (isLoading || meLoading) {
    return <LoadingFallback message="იტვირთება..." />;
  }

  if (isError || !quiz) {
    return (
      <p className="px-4 py-16 text-center text-sm text-destructive">
        {error instanceof Error ? error.message : "ვიქტორინა ვერ მოიძებნა"}
      </p>
    );
  }

  const loginNext = `/login?next=${encodeURIComponent(`/quizzes/${slug}`)}`;
  const isStudent = me?.role === "USER";
  const questions = quiz.questions ?? [];
  const current = questions[index];

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-10 md:px-6">
      <Button variant="ghost" render={<Link href="/quizzes" />}>
        <ArrowLeft className="size-4" />
        სიაში დაბრუნება
      </Button>

      <div className="space-y-3 rounded-2xl border border-white/10 bg-card p-6 shadow-sm">
        <h1 className="text-3xl font-extrabold tracking-tight">{quiz.title}</h1>
        <p className="text-sm text-muted-foreground">
          {quiz.questionCount} კითხვა · ტაიმერი არ არის · კითხვები ყველასთვის
          ჩანს · პასუხის გაცემა მხოლოდ სტუდენტს
        </p>
        <p className="leading-relaxed text-muted-foreground">
          {quiz.description?.trim() || "აღწერა არ არის დამატებული."}
        </p>

        {!me ? (
          <div className="space-y-3 pt-2">
            <Button render={<Link href={loginNext} />}>
              შესვლა და პასუხის გაცემა
            </Button>
          </div>
        ) : null}

        {me && !isStudent ? (
          <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-700 dark:text-amber-200">
            პასუხის გაცემა მხოლოდ სტუდენტის ანგარიშით შეიძლება. კითხვების ნახვა
            თავისუფალია.
          </p>
        ) : null}

        {isStudent ? (
          <Button
            size="lg"
            className="mt-2"
            disabled={startAttempt.isPending}
            onClick={() =>
              startAttempt.mutate(quiz.id, {
                onSuccess: (attempt) => {
                  router.push(
                    `/quizzes/${quiz.slug}/attempt/${attempt.attemptId}`,
                  );
                },
              })
            }
          >
            <Play className="size-4" />
            {startAttempt.isPending ? "იწყება..." : "პასუხის გაცემა"}
          </Button>
        ) : null}
      </div>

      {current ? (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-1.5">
            {questions.map((question, questionIndex) => (
              <button
                key={question.questionId}
                type="button"
                onClick={() => setIndex(questionIndex)}
                className={cn(
                  "flex size-8 items-center justify-center rounded-lg text-xs font-semibold",
                  questionIndex === index
                    ? "bg-primary/15 text-primary ring-2 ring-primary"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {question.sortOrder}
              </button>
            ))}
          </div>

          <div className="space-y-4 rounded-2xl border border-white/10 bg-card p-5 shadow-sm">
            <p className="text-sm text-muted-foreground">
              კითხვა {current.sortOrder}/{questions.length}
            </p>
            <h2 className="text-lg font-bold leading-snug">{current.prompt}</h2>
            {current.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={current.imageUrl}
                alt=""
                className="max-h-64 w-full rounded-xl object-contain"
              />
            ) : null}
            <div className="grid gap-2">
              {current.options.map((option) => (
                <div
                  key={option.id}
                  className="flex items-start gap-3 rounded-xl border border-white/10 px-4 py-3 text-left text-sm"
                >
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-muted-foreground/40" />
                  <span>{option.text}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button
              variant="outline"
              disabled={index === 0}
              onClick={() => setIndex((value) => Math.max(0, value - 1))}
            >
              <ChevronLeft className="size-4" />
              წინა
            </Button>
            <Button
              disabled={index >= questions.length - 1}
              onClick={() =>
                setIndex((value) => Math.min(questions.length - 1, value + 1))
              }
            >
              შემდეგი
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
