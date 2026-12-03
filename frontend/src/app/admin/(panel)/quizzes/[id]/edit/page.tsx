import { AdminQuizEditPage } from "@/features/admin/components/admin-quiz-edit-page";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function AdminQuizEditRoutePage({ params }: PageProps) {
  const { id } = await params;
  return <AdminQuizEditPage quizId={id} />;
}
