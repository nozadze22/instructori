import { QuizPlayer } from "@/features/quizzes/components/quiz-player";

type PageProps = {
  params: Promise<{ attemptId: string }>;
};

/** თეორიის გამოცდის სიმულაცია (არა პრაქტიკული ქვიზი). */
export default async function TheoryExamAttemptPage({ params }: PageProps) {
  const { attemptId } = await params;
  return <QuizPlayer attemptId={attemptId} />;
}