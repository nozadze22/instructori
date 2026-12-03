"use client";

import Link from "next/link";
import { BookOpenCheck, History } from "lucide-react";

import { LoadingFallback } from "@/components/shared/loading";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { useGetMe } from "@/features/auth/login/hooks/login";
import { usePublishedQuizzes } from "@/features/quizzes/hooks/quizzes";

export function QuizCatalogPage() {
  const { data: me } = useGetMe();
  const { data = [], isLoading, isError, error } = usePublishedQuizzes();

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-10 md:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <p className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.18em] text-primary uppercase">
            <BookOpenCheck className="size-4" />
            ვიქტორინები
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">
            ცოდნის შემოწმება
          </h1>
          <p className="max-w-2xl text-muted-foreground">
            კითხვები ყველასთვის ჩანს. პასუხის გაცემა მხოლოდ სტუდენტის ანგარიშით —
            შედეგი და განმარტებები დასრულების შემდეგ.
          </p>
        </div>
        {me?.role === "USER" ? (
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href="/profile#profile-quiz-history" />}
          >
            <History className="size-4" />
            ისტორია
          </Button>
        ) : null}
      </div>

      {isLoading ? <LoadingFallback message="ვიქტორინები იტვირთება..." /> : null}
      {isError ? (
        <p className="text-sm text-destructive">
          {error instanceof Error ? error.message : "შეცდომა"}
        </p>
      ) : null}

      {!isLoading && !isError && data.length === 0 ? (
        <p className="py-16 text-center text-muted-foreground">
          გამოქვეყნებული ვიქტორინები ჯერ არ არის.
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        {data.map((quiz) => (
          <Card key={quiz.id} className="flex flex-col">
            <CardHeader className="space-y-1">
              <h2 className="text-lg font-bold">{quiz.title}</h2>
              <p className="text-xs text-muted-foreground">
                {quiz.questionCount} კითხვა
              </p>
            </CardHeader>
            <CardContent className="flex-1">
              <p className="line-clamp-3 text-sm text-muted-foreground">
                {quiz.description?.trim() || "აღწერა არ არის."}
              </p>
            </CardContent>
            <CardFooter>
              <Button
                className="w-full"
                render={<Link href={`/quizzes/${quiz.slug}`} />}
              >
                დეტალები
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
