import { QuizPlayer } from "@/features/quizzes/components/quiz-player";

type PageProps = {
  params: Promise<{ slug: string; attemptId: string }>;
};

export default async function TheoryAttemptPage({ params }: PageProps) {
  const { attemptId } = await params;
  return <QuizPlayer attemptId={attemptId} />;
}