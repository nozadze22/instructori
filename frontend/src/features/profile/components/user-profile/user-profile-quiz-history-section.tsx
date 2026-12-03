"use client";

import { useState } from "react";

import { QuizAttemptsHistoryPanel } from "@/features/quizzes/components/quiz-attempts-history-panel";
import { useNearViewport } from "@/hooks/use-near-viewport";

export function UserProfileQuizHistorySection() {
  const [hashTarget] = useState(
    () =>
      typeof window !== "undefined" &&
      window.location.hash.replace(/^#/, "") === "profile-quiz-history",
  );
  const { ref, isNear } = useNearViewport({ rootMargin: "320px 0px" });
  const loadHistory = isNear || hashTarget;

  return (
    <section
      ref={ref}
      id="profile-quiz-history"
      className="scroll-mt-24 rounded-2xl border border-slate-200/80 bg-card p-5 shadow-lg shadow-slate-900/[0.04] sm:p-6 dark:border-white/10"
    >
      {loadHistory ? (
        <QuizAttemptsHistoryPanel compact showTitle />
      ) : (
        <p className="py-8 text-center text-sm text-muted-foreground">
          ქვიზის ისტორია ჩაიტვირთება ჩამოსქროლვისას…
        </p>
      )}
    </section>
  );
}