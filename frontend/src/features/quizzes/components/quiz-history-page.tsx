"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { LoadingFallback } from "@/components/shared/loading";
import { Button } from "@/components/ui/button";
import { AuthGate } from "@/features/auth/components/auth-gate";
import { QuizAttemptsHistoryPanel } from "@/features/quizzes/components/quiz-attempts-history-panel";
import { THEORY_BASE_PATH } from "@/lib/learning-paths";
import { FORBIDDEN_PATH } from "@/lib/route-access";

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
  return (
    <AuthGate
      roles={["USER"]}
      redirectTo={FORBIDDEN_PATH}
      loginRedirect="/login?next=/theory/history"
    >
      <QuizHistoryInner />
    </AuthGate>
  );
}
