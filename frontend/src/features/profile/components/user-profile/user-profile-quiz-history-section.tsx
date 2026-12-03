import { QuizAttemptsHistoryPanel } from "@/features/quizzes/components/quiz-attempts-history-panel";

export function UserProfileQuizHistorySection() {
  return (
    <section
      id="profile-quiz-history"
      className="scroll-mt-24 rounded-2xl border border-slate-200/80 bg-card p-5 shadow-lg shadow-slate-900/[0.04] sm:p-6 dark:border-white/10"
    >
      <QuizAttemptsHistoryPanel compact showTitle />
    </section>
  );
}