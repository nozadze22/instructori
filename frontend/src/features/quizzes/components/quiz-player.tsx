"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";

import { LoadingFallback } from "@/components/shared/loading";
import { ProfileEditModal } from "@/components/shared/profile-edit-modal";
import { Button } from "@/components/ui/button";
import { AuthGate } from "@/features/auth/components/auth-gate";
import {
  useQuizAttempt,
  useSaveQuizAnswer,
  useSubmitQuizAttempt,
} from "@/features/quizzes/hooks/quizzes";
import { cn } from "@/lib/utils";

function QuizPlayerInner({ attemptId }: { attemptId: string }) {
  const router = useRouter();
  const { data, isLoading, isError, error } = useQuizAttempt(attemptId);
  const saveAnswer = useSaveQuizAnswer(attemptId);
  const submitAttempt = useSubmitQuizAttempt(attemptId);
  const [index, setIndex] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const questions = data?.questions ?? [];
  const current = questions[index];
  const progress = useMemo(() => {
    if (!data) return 0;
    return Math.round((data.answeredCount / data.total) * 100);
  }, [data]);

  if (isLoading) {
    return <LoadingFallback message="ტესტი იტვირთება..." />;
  }

  if (isError || !data || !current) {
    return (
      <p className="px-4 py-16 text-center text-sm text-destructive">
        {error instanceof Error ? error.message : "მცდელობა ვერ მოიძებნა"}
      </p>
    );
  }

  const unanswered = data.total - data.answeredCount;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8 md:px-6">
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3 text-sm">
          <p className="font-semibold text-foreground">{data.quizTitle}</p>
          <p className="tabular-nums text-muted-foreground">
            {index + 1}/{data.total}
          </p>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="text-xs text-muted-foreground">
          პასუხგაცემული: {data.answeredCount}/{data.total}
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {questions.map((question, questionIndex) => (
          <button
            key={question.questionId}
            type="button"
            onClick={() => setIndex(questionIndex)}
            className={cn(
              "flex size-8 items-center justify-center rounded-lg text-xs font-semibold",
              questionIndex === index && "ring-2 ring-primary",
              question.selectedOptionId
                ? "bg-primary/15 text-primary"
                : "bg-muted text-muted-foreground",
            )}
          >
            {question.sortOrder}
          </button>
        ))}
      </div>

      <div className="space-y-4 rounded-2xl border border-white/10 bg-card p-5 shadow-sm md:p-6">
        <h2 className="text-lg font-bold leading-snug md:text-xl">
          {current.prompt}
        </h2>
        {current.imageUrl ? (
          <div className="relative aspect-video overflow-hidden rounded-xl bg-muted">
            <Image
              src={current.imageUrl}
              alt=""
              fill
              className="object-contain"
              sizes="(max-width: 768px) 100vw, 720px"
            />
          </div>
        ) : null}

        <div className="grid gap-2">
          {current.options.map((option) => {
            const selected = current.selectedOptionId === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() =>
                  saveAnswer.mutate({
                    questionId: current.questionId,
                    selectedOptionId: option.id,
                  })
                }
                className={cn(
                  "flex items-start gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors",
                  selected
                    ? "border-primary bg-primary/10 text-foreground"
                    : "border-white/10 hover:border-primary/30 hover:bg-muted/50",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border",
                    selected
                      ? "border-primary bg-primary text-on-primary"
                      : "border-muted-foreground/40",
                  )}
                >
                  {selected ? <Check className="size-3" /> : null}
                </span>
                <span>{option.text}</span>
              </button>
            );
          })}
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
        {index < questions.length - 1 ? (
          <Button onClick={() => setIndex((value) => value + 1)}>
            შემდეგი
            <ChevronRight className="size-4" />
          </Button>
        ) : (
          <Button onClick={() => setConfirmOpen(true)}>დასრულება</Button>
        )}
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
                router.push(`/quizzes/results/${attemptId}`);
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

export function QuizPlayer({
  slug,
  attemptId,
}: {
  slug: string;
  attemptId: string;
}) {
  return (
    <AuthGate
      roles={["USER"]}
      redirectTo={`/login?next=${encodeURIComponent(`/quizzes/${slug}/attempt/${attemptId}`)}`}
      loginRedirect={`/login?next=${encodeURIComponent(`/quizzes/${slug}/attempt/${attemptId}`)}`}
    >
      <QuizPlayerInner attemptId={attemptId} />
    </AuthGate>
  );
}
