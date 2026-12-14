"use client";

import Link from "next/link";
import { ArrowLeft, BookOpenCheck, LogIn } from "lucide-react";

import { LoadingFallback } from "@/components/shared/loading";
import { Button } from "@/components/ui/button";
import { useGetMe } from "@/features/auth/login/hooks/login";
import { QuizAttemptsHistoryPanel } from "@/features/quizzes/components/quiz-attempts-history-panel";
import { THEORY_BASE_PATH } from "@/lib/learning-paths";

function QuizHistoryGuest() {
  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-b from-sky-50/80 via-background to-background dark:from-sky-950/20">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-10 md:px-8 md:py-14">
        <Button
          variant="ghost"
          className="w-fit cursor-pointer gap-2 rounded-xl"
          nativeButton={false}
          render={<Link href={THEORY_BASE_PATH} />}
        >
          <ArrowLeft className="size-4" />
          თეორია
        </Button>

        <div className="rounded-3xl border border-primary/15 bg-gradient-to-br from-primary/8 via-card to-sky-500/5 p-8 shadow-[0_20px_50px_-28px_rgba(2,132,199,0.35)]">
          <p className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold tracking-wide text-primary uppercase">
            <BookOpenCheck className="size-3.5" />
            გამოცდის ისტორია
          </p>
          <h1 className="mt-4 text-2xl font-bold tracking-tight">
            უფასო სწავლა და გამოცდა — შესვლის გარეშე
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
            ბილეთები, კითხვების ბანკი და გამოცდის სიმულაცია ყველასთვის ღიაა.
            ამ ბრაუზერში გავლილი გამოცდები აქ ჩანს მხოლოდ შესვლის შემდეგ — სანამ
            არ შეხვალ, ისტორია არ ინახება სერვერზე.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button
              size="lg"
              nativeButton={false}
              render={<Link href={`${THEORY_BASE_PATH}#exam`} />}
            >
              გამოცდის დაწყება
            </Button>
            <Button
              variant="outline"
              size="lg"
              nativeButton={false}
              render={
                <Link
                  href={`/login?next=${encodeURIComponent("/theory/history")}`}
                />
              }
            >
              <LogIn className="size-4" />
              შესვლა (ისტორიის შესანახად)
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function QuizHistoryInner() {
  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-b from-sky-50/80 via-background to-background dark:from-sky-950/20">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-10 md:px-8 md:py-14">
        <Button
          variant="ghost"
          className="w-fit cursor-pointer gap-2 rounded-xl"
          nativeButton={false}
          render={<Link href={THEORY_BASE_PATH} />}
        >
          <ArrowLeft className="size-4" />
          თეორია
        </Button>
        <QuizAttemptsHistoryPanel fullPage />
      </div>
    </div>
  );
}

export function QuizHistoryPage() {
  const { data: me, isLoading, isFetching, isError } = useGetMe();

  if (isLoading || isFetching) {
    return <LoadingFallback message="იტვირთება..." />;
  }

  if (!me || isError || me.role !== "USER") {
    return <QuizHistoryGuest />;
  }

  return <QuizHistoryInner />;
}