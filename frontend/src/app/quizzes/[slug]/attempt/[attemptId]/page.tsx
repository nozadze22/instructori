import { QuizPlayer } from "@/features/quizzes/components/quiz-player";

type PageProps = {
  params: Promise<{ slug: string; attemptId: string }>;
};

export default async function QuizAttemptPage({ params }: PageProps) {
  const { slug, attemptId } = await params;
  return <QuizPlayer slug={slug} attemptId={attemptId} />;
}
