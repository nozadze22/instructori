import { QuizResultsPage } from "@/features/quizzes/components/quiz-results-page";

type PageProps = {
  params: Promise<{ attemptId: string }>;
};

export default async function QuizResultRoutePage({ params }: PageProps) {
  const { attemptId } = await params;
  return <QuizResultsPage attemptId={attemptId} />;
}
