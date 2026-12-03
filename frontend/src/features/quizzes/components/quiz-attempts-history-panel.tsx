"use client";

import Link from "next/link";
import {
  ArrowRight,
  BookOpenCheck,
  CalendarClock,
  CheckCircle2,
  Clock,
  Eye,
  Info,
  Lock,
  Medal,
  Sparkles,
} from "lucide-react";
import { useMemo } from "react";

import { LoadingFallback } from "@/components/shared/loading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { MyAttemptItem, QuizPerQuizState } from "@/features/quizzes/api/quizzes";
import {
  quizAnswerKeyDeepLink,
  QUIZ_MAX_ATTEMPTS_PER_USER,
} from "@/features/quizzes/quiz-constants";
import {
  useMyQuizAttempts,
  useQuizStudentState,
} from "@/features/quizzes/hooks/quizzes";
import { cn } from "@/lib/utils";

function formatWhen(iso: string) {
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

function scoreTone(percent: number) {
  if (percent >= 80) return "text-emerald-600 dark:text-emerald-400";
  if (percent >= 50) return "text-primary";
  return "text-rose-600 dark:text-rose-400";
}

function scoreRingClass(percent: number) {
  if (percent >= 80) return "from-emerald-500/20 to-emerald-600/5 border-emerald-500/35";
  if (percent >= 50) return "from-primary/20 to-sky-500/5 border-primary/35";
  return "from-rose-500/15 to-rose-600/5 border-rose-500/35";
}

export function QuizAttemptsHistoryPanel({
  className,
  compact,
  showTitle = true,
  fullPage,
  queriesEnabled = true,
}: {
  className?: string;
  compact?: boolean;
  showTitle?: boolean;
  fullPage?: boolean;
  queriesEnabled?: boolean;
}) {
  const { data = [], isLoading, isError, error } = useMyQuizAttempts(queriesEnabled);
  const { data: studentState } = useQuizStudentState(queriesEnabled);
  const maxAttempts =
    studentState?.maxAttemptsPerQuiz ?? QUIZ_MAX_ATTEMPTS_PER_USER;

  const stateByQuizId = useMemo(() => {
    const map = new Map<string, QuizPerQuizState>();
    for (const row of studentState?.quizzes ?? []) {
      map.set(row.quizId, row);
    }
    return map;
  }, [studentState?.quizzes]);

  const { attempts, bestByQuiz } = useMemo(() => {
    const sorted = [...data].sort(
      (a, b) =>
        new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime(),
    );
    const byQuiz = new Map<string, MyAttemptItem[]>();
    for (const row of sorted) {
      const list = byQuiz.get(row.quizId) ?? [];
      list.push(row);
      byQuiz.set(row.quizId, list);
    }
    const best = new Map<string, number>();
    for (const [quizId, rows] of byQuiz) {
      const completed = rows.filter(
        (r) => r.status === "COMPLETED" && r.scorePercent != null,
      );
      if (completed.length > 0) {
        best.set(
          quizId,
          Math.max(...completed.map((r) => r.scorePercent ?? 0)),
        );
      }
    }
    return { attempts: sorted, bestByQuiz: best };
  }, [data]);

  if (isLoading) {
    return (
      <LoadingFallback message="ვიქტორინის ისტორია იტვირთება..." />
    );
  }

  if (isError) {
    return (
      <p className="text-sm text-destructive">
        {error instanceof Error ? error.message : "ისტორია ვერ ჩაიტვირთა"}
      </p>
    );
  }

  return (
    <div className={cn("space-y-5", fullPage && "space-y-6", className)}>
      {showTitle ? (
        <div
          className={cn(
            "flex flex-wrap items-end justify-between gap-4",
            fullPage &&
              "rounded-3xl border border-primary/15 bg-gradient-to-br from-primary/8 via-card to-sky-500/5 p-6 shadow-[0_20px_50px_-28px_rgba(2,132,199,0.45)]",
          )}
        >
          <div className="space-y-2">
            <p className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold tracking-wide text-primary uppercase">
              <BookOpenCheck className="size-3.5" />
              ვიქტორინები
            </p>
            <h2
              className={cn(
                "font-extrabold tracking-tight text-foreground",
                compact ? "text-xl" : "text-2xl md:text-3xl",
              )}
            >
              ჩემი მცდელობები
            </h2>
            <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
              თითო სტუდენტს თითო ვიქტორინაზე მხოლოდ{" "}
              <span className="font-semibold text-foreground">
                {maxAttempts} მცდელობა
              </span>{" "}
              აქვს. {maxAttempts}-ის ამოწურვის შემდეგ ახალი ტესტი ვერ დაიწყება
              — მხოლოდ კითხვებისა და სწორი პასუხების ნახვა შეგიძლია.
            </p>
          </div>
          <Button
            variant="outline"
            size={fullPage ? "default" : "sm"}
            className="cursor-pointer gap-2 rounded-xl"
            nativeButton={false}
            render={<Link href="/sarchvevi#quizzes" />}
          >
            სარჩევი
            <ArrowRight className="size-4" />
          </Button>
        </div>
      ) : null}

      {showTitle ? (
        <div className="flex items-start gap-3 rounded-2xl border border-primary/15 bg-primary/5 px-4 py-3.5 text-sm text-foreground/85">
          <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          <p className="leading-relaxed">
            ქვედა ბარათებზე ჩანს „მცდელობა{" "}
            <span className="font-semibold">1/{maxAttempts}</span>
            “ … „{maxAttempts}/{maxAttempts}“. როცა ყველა მცდელობა გამოყენებულია,
            გამოჩნდება ღილაკი{" "}
            <span className="font-semibold">„კითხვები და პასუხები“</span>.
          </p>
        </div>
      ) : null}

      {attempts.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-primary/25 bg-primary/5 px-6 py-16 text-center">
          <Sparkles className="mx-auto mb-3 size-8 text-primary/60" />
          <p className="text-base font-semibold text-foreground">
            ჯერ არც ერთი მცდელობა არ გაქვს
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            დაიწყე სარჩევიდან — ისტორია აქ გამოჩნდება.
          </p>
        </div>
      ) : (
        <ul className={cn("space-y-4", fullPage && "space-y-5")}>
          {attempts.map((attempt) => {
            const rankInQuiz = (() => {
              const quizRows = data
                .filter((r) => r.quizId === attempt.quizId)
                .sort(
                  (a, b) =>
                    new Date(a.startedAt).getTime() -
                    new Date(b.startedAt).getTime(),
                );
              const idx = quizRows.findIndex(
                (r) => r.attemptId === attempt.attemptId,
              );
              return idx >= 0 ? idx + 1 : 1;
            })();
            const best = bestByQuiz.get(attempt.quizId);
            const isBest =
              attempt.status === "COMPLETED" &&
              best != null &&
              Math.round(attempt.scorePercent ?? 0) === Math.round(best);
            const completed = attempt.status === "COMPLETED";
            const score = Math.round(attempt.scorePercent ?? 0);
            const finishedAt = attempt.completedAt ?? null;
            const quizState = stateByQuizId.get(attempt.quizId);
            const attemptsExhausted = Boolean(quizState?.attemptsExhausted);
            const attemptRank = Math.min(rankInQuiz, maxAttempts);

            return (
              <li key={attempt.attemptId}>
                <article
                  className={cn(
                    "group relative overflow-hidden rounded-3xl border bg-card shadow-[0_12px_40px_-24px_rgba(2,132,199,0.35)] transition hover:shadow-[0_20px_48px_-20px_rgba(2,132,199,0.45)]",
                    completed
                      ? "border-primary/15"
                      : "border-amber-500/25",
                    fullPage ? "p-6 sm:p-7" : "p-5 sm:p-6",
                  )}
                >
                  <div
                    aria-hidden
                    className={cn(
                      "absolute inset-y-0 left-0 w-1.5",
                      completed
                        ? "bg-gradient-to-b from-sky-400 via-primary to-sky-700"
                        : "bg-gradient-to-b from-amber-400 to-amber-600",
                    )}
                  />

                  <div className="flex flex-col gap-5 pl-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                    <div className="min-w-0 flex-1 space-y-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant="secondary"
                          className="rounded-lg px-2.5 py-1 text-xs font-bold tabular-nums"
                        >
                          მცდელობა {attemptRank}/{maxAttempts}
                        </Badge>
                        {completed ? (
                          <Badge className="gap-1 rounded-lg bg-emerald-500/15 text-emerald-800 dark:text-emerald-200">
                            <CheckCircle2 className="size-3" />
                            გავლილია
                          </Badge>
                        ) : (
                          <Badge className="gap-1 rounded-lg bg-amber-500/15 text-amber-900 dark:text-amber-100">
                            <Clock className="size-3" />
                            მიმდინარე
                          </Badge>
                        )}
                        {isBest ? (
                          <Badge className="gap-1 rounded-lg bg-amber-500/20 text-amber-950 dark:text-amber-100">
                            <Medal className="size-3.5" />
                            საუკეთესო
                          </Badge>
                        ) : null}
                        {attemptsExhausted ? (
                          <Badge className="gap-1 rounded-lg bg-slate-500/15 text-slate-800 dark:text-slate-100">
                            <Lock className="size-3" />
                            ლიმიტი ({maxAttempts}/{maxAttempts})
                          </Badge>
                        ) : null}
                      </div>

                      <h3 className="text-lg font-extrabold leading-snug tracking-tight text-foreground sm:text-xl">
                        {attempt.quizTitle}
                      </h3>

                      <div className="grid gap-2 text-sm sm:grid-cols-1">
                        <p className="inline-flex items-start gap-2 text-muted-foreground">
                          <CalendarClock className="mt-0.5 size-4 shrink-0 text-primary" />
                          <span>
                            <span className="font-semibold text-foreground">
                              დაწყება:{" "}
                            </span>
                            {formatWhen(attempt.startedAt)}
                          </span>
                        </p>
                        {finishedAt ? (
                          <p className="inline-flex items-start gap-2 text-muted-foreground">
                            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                            <span>
                              <span className="font-semibold text-foreground">
                                გავლილია:{" "}
                              </span>
                              {formatWhen(finishedAt)}
                            </span>
                          </p>
                        ) : null}
                      </div>

                      {completed ? (
                        <p className="text-sm text-muted-foreground">
                          სწორი პასუხები:{" "}
                          <span className="font-bold text-foreground">
                            {attempt.correctCount ?? 0}
                          </span>
                          <span className="text-muted-foreground/80">
                            {" "}
                            · არასწორი{" "}
                            {attempt.incorrectCount ?? 0}
                          </span>
                        </p>
                      ) : null}
                    </div>

                    <div className="flex shrink-0 flex-col items-stretch gap-3 sm:items-end">
                      {completed ? (
                        <div
                          className={cn(
                            "flex size-24 items-center justify-center rounded-2xl border bg-gradient-to-br sm:size-28",
                            scoreRingClass(score),
                          )}
                        >
                          <div className="text-center">
                            <p
                              className={cn(
                                "text-3xl font-extrabold tabular-nums sm:text-4xl",
                                scoreTone(score),
                              )}
                            >
                              {score}%
                            </p>
                            <p className="text-[10px] font-bold tracking-wide text-muted-foreground uppercase">
                              ქულა
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-5 py-4 text-center">
                          <p className="text-xs font-bold tracking-wide text-amber-900 uppercase dark:text-amber-100">
                            ტესტი არ არის დასრულებული
                          </p>
                        </div>
                      )}

                      {attempt.status === "IN_PROGRESS" ? (
                        <Button
                          size="lg"
                          className="cursor-pointer rounded-xl font-bold shadow-md shadow-primary/20"
                          nativeButton={false}
                          render={
                            <Link
                              href={`/quizzes/${attempt.quizSlug}/attempt/${attempt.attemptId}`}
                            />
                          }
                        >
                          გაგრძელება
                        </Button>
                      ) : (
                        <Button
                          size="lg"
                          variant="outline"
                          className="cursor-pointer rounded-xl border-primary/25 font-semibold"
                          nativeButton={false}
                          render={
                            <Link
                              href={`/quizzes/results/${attempt.attemptId}`}
                            />
                          }
                        >
                          სრული შედეგი
                        </Button>
                      )}

                      {attemptsExhausted ? (
                        <Button
                          size="lg"
                          variant="secondary"
                          className="cursor-pointer gap-2 rounded-xl font-semibold"
                          nativeButton={false}
                          render={
                            <Link href={quizAnswerKeyDeepLink(attempt.quizSlug)} />
                          }
                        >
                          <Eye className="size-4" />
                          კითხვები და პასუხები
                        </Button>
                      ) : quizState && !attemptsExhausted ? (
                        <p className="text-center text-xs text-muted-foreground">
                          დარჩა {quizState.remainingAttempts}/{maxAttempts}{" "}
                          მცდელობა
                        </p>
                      ) : null}
                    </div>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}