import { ApiRequestError } from "@/lib/api";
import { getTheoryApiUrl, theoryApiRequest } from "@/lib/theory-api";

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
  number?: number;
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
  number?: number;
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

type AdminTicketListRow = {
  id: string;
  number: number;
  title: string;
  description: string | null;
  status: QuizStatus;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  _count: { questions: number };
};

type AdminTicketDetail = AdminTicketListRow & {
  questions: AdminQuizQuestion[];
};

function mapTicketListItem(row: AdminTicketListRow): AdminQuizListItem {
  return {
    id: row.id,
    number: row.number,
    title: row.title,
    slug: String(row.number),
    description: row.description,
    status: row.status,
    publishedAt: row.publishedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    _count: { questions: row._count.questions, attempts: 0 },
  };
}

function mapTicketDetail(row: AdminTicketDetail): AdminQuizDetail {
  return {
    ...mapTicketListItem(row),
    questions: row.questions,
  };
}

export function listAdminQuizzes() {
  return theoryApiRequest<AdminTicketListRow[]>("/admin/tickets").then((rows) =>
    rows.map(mapTicketListItem),
  );
}

export function getAdminQuiz(id: string) {
  return theoryApiRequest<AdminTicketDetail>(`/admin/tickets/${id}`).then(
    mapTicketDetail,
  );
}

export function createAdminQuiz(data: {
  number: number;
  title: string;
  description?: string;
}) {
  return theoryApiRequest<AdminTicketDetail>("/admin/tickets", {
    method: "POST",
    body: JSON.stringify(data),
  }).then(mapTicketDetail);
}

export function updateAdminQuiz(
  id: string,
  data: Partial<{
    number: number;
    title: string;
    description: string | null;
  }>,
) {
  return theoryApiRequest<AdminTicketDetail>(`/admin/tickets/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  }).then(mapTicketDetail);
}

export function publishAdminQuiz(id: string) {
  return theoryApiRequest<AdminTicketDetail>(`/admin/tickets/${id}/publish`, {
    method: "POST",
  }).then(mapTicketDetail);
}

export function archiveAdminQuiz(id: string) {
  return theoryApiRequest<AdminTicketDetail>(`/admin/tickets/${id}/archive`, {
    method: "POST",
  }).then(mapTicketDetail);
}

export function deleteAdminQuiz(id: string) {
  return theoryApiRequest<{ ok: boolean }>(`/admin/tickets/${id}`, {
    method: "DELETE",
  });
}

export function addAdminQuestion(quizId: string, data: QuestionPayload) {
  return theoryApiRequest<AdminQuizQuestion>(
    `/admin/tickets/${quizId}/questions`,
    {
      method: "POST",
      body: JSON.stringify(data),
    },
  );
}

export function updateAdminQuestion(
  quizId: string,
  questionId: string,
  data: Partial<QuestionPayload>,
) {
  return theoryApiRequest<AdminQuizQuestion>(
    `/admin/tickets/${quizId}/questions/${questionId}`,
    {
      method: "PATCH",
      body: JSON.stringify(data),
    },
  );
}

export function deleteAdminQuestion(quizId: string, questionId: string) {
  return theoryApiRequest<{ ok: boolean }>(
    `/admin/tickets/${quizId}/questions/${questionId}`,
    { method: "DELETE" },
  );
}

export function setAdminCorrectOption(
  quizId: string,
  questionId: string,
  optionId: string,
) {
  return theoryApiRequest<AdminQuizQuestion>(
    `/admin/tickets/${quizId}/questions/${questionId}/correct`,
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
    getTheoryApiUrl(
      `/admin/tickets/${quizId}/questions/${questionId}/image`,
    ),
    {
      method: "POST",
      credentials: "include",
      body: formData,
    },
  );

  if (!response.ok) {
    const text = (await response.text()).trim();
    throw new ApiRequestError(text || "სურათი ვერ აიტვირთა", response.status);
  }

  return (await response.json()) as AdminQuizQuestion;
}

export function removeAdminQuestionImage(quizId: string, questionId: string) {
  return theoryApiRequest<AdminQuizQuestion>(
    `/admin/tickets/${quizId}/questions/${questionId}/image`,
    { method: "DELETE" },
  );
}