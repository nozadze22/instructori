import { apiRequest, getApiUrl } from "@/lib/api";

export type QuizStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export type AdminQuizOption = {
  id: string;
  sortOrder: number;
  text: string;
  isCorrect: boolean;
};

export type AdminQuizQuestion = {
  id: string;
  sortOrder: number;
  prompt: string;
  imageUrl: string | null;
  explanation: string | null;
  correctOptionId: string | null;
  options: AdminQuizOption[];
};

export type AdminQuizDetail = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  status: QuizStatus;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  questions: AdminQuizQuestion[];
};

export type AdminQuizListItem = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  status: QuizStatus;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  _count: { questions: number; attempts: number };
};

export type QuestionPayload = {
  sortOrder?: number;
  prompt: string;
  explanation?: string | null;
  options: { sortOrder: number; text: string }[];
  correctOptionSortOrder?: number;
  correctOptionId?: string;
};

export function listAdminQuizzes() {
  return apiRequest<AdminQuizListItem[]>("/admin/quizzes");
}

export function getAdminQuiz(id: string) {
  return apiRequest<AdminQuizDetail>(`/admin/quizzes/${id}`);
}

export function createAdminQuiz(data: {
  title: string;
  description?: string;
}) {
  return apiRequest<AdminQuizDetail>("/admin/quizzes", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateAdminQuiz(
  id: string,
  data: Partial<{ title: string; description: string | null; slug: string }>,
) {
  return apiRequest<AdminQuizDetail>(`/admin/quizzes/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function publishAdminQuiz(id: string) {
  return apiRequest<AdminQuizDetail>(`/admin/quizzes/${id}/publish`, {
    method: "POST",
  });
}

export function archiveAdminQuiz(id: string) {
  return apiRequest<AdminQuizDetail>(`/admin/quizzes/${id}/archive`, {
    method: "POST",
  });
}

export function deleteAdminQuiz(id: string) {
  return apiRequest<{ ok: boolean }>(`/admin/quizzes/${id}`, {
    method: "DELETE",
  });
}

export function addAdminQuestion(quizId: string, data: QuestionPayload) {
  return apiRequest<AdminQuizQuestion>(`/admin/quizzes/${quizId}/questions`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateAdminQuestion(
  quizId: string,
  questionId: string,
  data: Partial<QuestionPayload>,
) {
  return apiRequest<AdminQuizQuestion>(
    `/admin/quizzes/${quizId}/questions/${questionId}`,
    {
      method: "PATCH",
      body: JSON.stringify(data),
    },
  );
}

export function deleteAdminQuestion(quizId: string, questionId: string) {
  return apiRequest<{ ok: boolean }>(
    `/admin/quizzes/${quizId}/questions/${questionId}`,
    { method: "DELETE" },
  );
}

export function setAdminCorrectOption(
  quizId: string,
  questionId: string,
  optionId: string,
) {
  return apiRequest<AdminQuizQuestion>(
    `/admin/quizzes/${quizId}/questions/${questionId}/correct`,
    {
      method: "PUT",
      body: JSON.stringify({ optionId }),
    },
  );
}

export async function uploadAdminQuestionImage(
  quizId: string,
  questionId: string,
  file: File,
) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(
    getApiUrl(`/admin/quizzes/${quizId}/questions/${questionId}/image`),
    {
      method: "POST",
      credentials: "include",
      body: formData,
    },
  );

  if (!response.ok) {
    const text = (await response.text()).trim();
    throw new Error(text || "სურათი ვერ აიტვირთა");
  }

  return (await response.json()) as AdminQuizQuestion;
}

export function removeAdminQuestionImage(quizId: string, questionId: string) {
  return apiRequest<AdminQuizQuestion>(
    `/admin/quizzes/${quizId}/questions/${questionId}/image`,
    { method: "DELETE" },
  );
}
