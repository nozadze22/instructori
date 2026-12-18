"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, BookOpenCheck, ChevronRight, RefreshCw } from "lucide-react";

import { LoadingFallback } from "@/components/shared/loading";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { usePublishedQuizzes } from "@/features/quizzes/hooks/quizzes";

/** სარჩევის გვერდზე — ბილეთების მოკლე სია (საჯარო theory API). */
export function SarchveviQuizzesSection() {
  const {
    data: quizzesPage,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = usePublishedQuizzes("B", 1, true, 6);
  const quizzes = quizzesPage?.items ?? [];

  return (
    <section id="quizzes" className="scroll-mt-24 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-2">
          <p className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold tracking-[0.16em] text-primary uppercase">
            <BookOpenCheck className="size-3.5" />
            თეორია
          </p>
          <h2 className="text-2xl font-extrabold tracking-tight md:text-3xl">
            თეორიის ბილეთები
          </h2>
          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
            ვიდეოს შემდეგ გადადი სრულ კატალოგზე —{" "}
            <InlineLink href="/quizzes?license=B">თეორიის ბილეთები</InlineLink>.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          nativeButton={false}
          render={<Link href="/quizzes?license=B" />}
        >
          სრული კატალოგი
          <ArrowRight className="size-4" />
        </Button>
      </div>

      {isLoading ? (
        <LoadingFallback message="ბილეთები იტვირთება..." />
      ) : isError ? (
        <div className="space-y-3 rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-4">
          <p className="text-sm text-destructive">
            {error instanceof Error ? error.message : "ბილეთები ვერ ჩაიტვირთა"}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isFetching}
            onClick={() => void refetch()}
          >
            <RefreshCw className="size-4" />
            ხელახლა
          </Button>
        </div>
      ) : quizzes.length === 0 ? (
        <p className="rounded-3xl border border-dashed border-primary/20 bg-primary/5 px-4 py-12 text-center text-sm text-muted-foreground">
          გამოქვეყნებული ბილეთები ჯერ არ არის.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {quizzes.map((quiz) => (
            <li key={quiz.id}>
              <Card>
                <CardHeader className="space-y-1">
                  <p className="text-xs font-semibold text-primary">
                    ბილეთი №{quiz.slug}
                  </p>
                  <h3 className="font-bold leading-snug">{quiz.title}</h3>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  {quiz.questionCount} კითხვა
                </CardContent>
                <CardFooter>
                  <Button
                    variant="outline"
                    size="sm"
                    nativeButton={false}
                    render={
                      <Link href={`/quizzes/${quiz.slug}?license=B`} />
                    }
                  >
                    სწავლა
                    <ChevronRight className="size-4" />
                  </Button>
                </CardFooter>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function InlineLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="font-medium text-primary underline-offset-4 hover:underline"
    >
      {children}
    </Link>
  );
}