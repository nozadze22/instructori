"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import {
  ArrowLeft,
  CalendarCheck,
  CheckCircle2,
  History,
  RotateCcw,
  XCircle,
} from "lucide-react";

import { LoadingFallback } from "@/components/shared/loading";
import { Button } from "@/components/ui/button";
import { AuthGate } from "@/features/auth/components/auth-gate";
import {
  useQuizAttemptResult,
  useQuizStudentState,
  useStartQuizAttempt,
} from "@/features/quizzes/hooks/quizzes";
import { cn } from "@/lib/utils";

const OPTION_LETTERS = ["ა", "ბ", "გ", "დ"] as const;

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

function QuizResultsInner({ attemptId }: { attemptId: string }) {
  const router = useRouter();
  const { data, isLoading, isError, error } = useQuizAttemptResult(attemptId);
  const { data: studentState } = useQuizStudentState(true);
  const startAttempt = useStartQuizAttempt();

  const quizState = useMemo(
  () => studentState?.quizzes.find((q) => q.quizId === data?.quizId),
    [studentState, data?.quizId],
  );

  if (isLoading) {
    return <LoadingFallback message="შედეგი იტვირთება..." />;
  }

  if (isError || !data) {
    return (
      <p className="px-4 py-16 text-center text-sm text-destructive">
        {error instanceof Error ? error.message : "შედეგი ვერ მოიძებნა"}
      </p>
    );
  }

  const score = Math.round(data.scorePercent);
  const finishedLabel = formatWhen(data.completedAt);
  const canRetake = !quizState?.attemptsExhausted && quizState?.canStart !== false;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-b from-sky-50/70 via-background to-background dark:from-sky-950/15">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-10 md:px-8 md:py-12">
        <Button
          variant="ghost"
          className="w-fit cursor-pointer gap-2 rounded-xl"
          nativeButton={false}
          render={<Link href="/sarchvevi#quizzes" />}
        >
          <ArrowLeft className="size-4" />
          სარჩევი
        </Button>

        <div className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-sky-50 via-card to-primary/10 p-8 text-center shadow-[0_24px_60px_-28px_rgba(2,132,199,0.55)] dark:from-sky-950/30">
          <p className="text-sm font-semibold text-muted-foreground">
            {data.quizTitle}
          </p>
          <p className="mt-4 text-6xl font-extrabold text-primary tabular-nums md:text-7xl">
            {score}%
          </p>
          <p className="mt-3 text-base text-muted-foreground">
            სწორი:{" "}
            <strong className="text-emerald-600 dark:text-emerald-400">
              {data.correctCount}
            </strong>{" "}
            · არასწორი:{" "}
            <strong className="text-rose-600 dark:text-rose-400">
              {data.incorrectCount}
            </strong>{" "}
            · სულ {data.total}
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
            {canRetake ? (
              <Button
                size="lg"
                className="cursor-pointer gap-2 rounded-xl font-bold shadow-lg shadow-primary/25"
                disabled={startAttempt.isPending}
                onClick={() =>
                  startAttempt.mutate(data.quizId, {
                    onSuccess: (attempt) => {
                      router.push(
                        `/quizzes/${data.quizSlug}/attempt/${attempt.attemptId}`,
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

        <ul className="space-y-5">
          {data.items.map((item) => (
            <li key={item.questionId}>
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
                    <h3 className="text-lg font-extrabold leading-snug">
                      {item.prompt}
                    </h3>
                  </div>
                </div>

                {item.imageUrl ? (
                  <div className="relative aspect-video max-h-72 w-full overflow-hidden rounded-2xl bg-muted">
                    <Image
                      src={item.imageUrl}
                      alt=""
                      fill
                      className="object-contain"
                      sizes="(max-width: 768px) 100vw, 720px"
                    />
                  </div>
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
                          isSelected &&
                            !isCorrect &&
                            "border-rose-500/40 bg-rose-500/10",
                          !isSelected && !isCorrect && "border-border/70 bg-card/50",
                        )}
                      >
                        <span
                          className={cn(
                            "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold",
                            isCorrect && "bg-emerald-500 text-white",
                            isSelected &&
                              !isCorrect &&
                              "bg-rose-500 text-white",
                            !isSelected &&
                              !isCorrect &&
                              "bg-muted text-muted-foreground",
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
            </li>
          ))}
        </ul>

        <div className="sticky bottom-4 z-10 overflow-hidden rounded-3xl border border-primary/25 bg-card/95 p-6 text-center shadow-[0_20px_50px_-18px_rgba(2,132,199,0.45)] backdrop-blur">
          <p className="text-xs font-bold tracking-[0.16em] text-primary uppercase">
            საბოლოო ქულა
          </p>
          <p className="mt-2 text-5xl font-extrabold text-primary tabular-nums">
            {score}%
          </p>
          {finishedLabel ? (
            <p className="mt-2 text-sm text-muted-foreground">
              გავლილია · {finishedLabel}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function QuizResultsPage({ attemptId }: { attemptId: string }) {
  return (
    <AuthGate
      roles={["USER"]}
      redirectTo={`/login?next=${encodeURIComponent(`/quizzes/results/${attemptId}`)}`}
      loginRedirect={`/login?next=${encodeURIComponent(`/quizzes/results/${attemptId}`)}`}
    >
      <QuizResultsInner attemptId={attemptId} />
    </AuthGate>
  );
}