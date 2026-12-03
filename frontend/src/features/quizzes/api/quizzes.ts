import { apiRequest } from "@/lib/api";

export type PlayerOption = {
  id: string;
  text: string;
  sortOrder: number;
};

export type PublicQuizQuestion = {
  questionId: string;
  sortOrder: number;
  prompt: string;
  imageUrl: string | null;
  options: PlayerOption[];
  correctOptionId?: string | null;
  explanation?: string | null;
};

export type PublicQuiz = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  publishedAt: string | null;
  questionCount: number;
  canStart?: boolean;
  questions?: PublicQuizQuestion[];
};

export type PublicQuizDetail = PublicQuiz & {
  questions: PublicQuizQuestion[];
};

export type PlayerQuestion = {
  questionId: string;
  sortOrder: number;
  prompt: string;
  imageUrl: string | null;
  selectedOptionId: string | null;
  options: PlayerOption[];
};

export type PlayerAttempt = {
  attemptId: string;
  quizId: string;
  quizTitle: string;
  quizSlug: string;
  status: "IN_PROGRESS" | "COMPLETED";
  total: number;
  answeredCount: number;
  questions: PlayerQuestion[];
};

export type AttemptResultItem = {
  questionId: string;
  sortOrder: number;
  prompt: string;
  imageUrl: string | null;
  explanation: string | null;
  selectedOptionId: string | null;
  correctOptionId: string;
  isCorrect: boolean;
  options: PlayerOption[];
};

export type AttemptResult = {
  attemptId: string;
  quizId: string;
  quizTitle: string;
  quizSlug: string;
  status: string;
  completedAt: string | null;
  total: number;
  correctCount: number;
  incorrectCount: number;
  scorePercent: number;
  items: AttemptResultItem[];
};

export type MyAttemptItem = {
  attemptId: string;
  quizId: string;
  quizTitle: string;
  quizSlug: string;
  quizStatus: string;
  status: "IN_PROGRESS" | "COMPLETED";
  startedAt: string;
  completedAt: string | null;
  scorePercent: number | null;
  correctCount: number | null;
  incorrectCount: number | null;
};

export function listPublishedQuizzes() {
  return apiRequest<PublicQuiz[]>("/quizzes");
}

export function getPublishedQuiz(slug: string) {
  return apiRequest<PublicQuizDetail>(`/quizzes/${slug}`);
}

export function startQuizAttempt(quizId: string) {
  return apiRequest<PlayerAttempt>(`/quizzes/${quizId}/start`, {
    method: "POST",
  });
}

export function getQuizAttempt(attemptId: string) {
  return apiRequest<PlayerAttempt>(`/quizzes/attempts/${attemptId}`);
}

export function saveQuizAnswer(
  attemptId: string,
  questionId: string,
  selectedOptionId: string,
) {
  return apiRequest<PlayerAttempt>(
    `/quizzes/attempts/${attemptId}/answers/${questionId}`,
    {
      method: "PUT",
      body: JSON.stringify({ selectedOptionId }),
    },
  );
}

export function submitQuizAttempt(attemptId: string) {
  return apiRequest<AttemptResult>(`/quizzes/attempts/${attemptId}/submit`, {
    method: "POST",
  });
}

export function getQuizAttemptResult(attemptId: string) {
  return apiRequest<AttemptResult>(`/quizzes/attempts/${attemptId}/result`);
}

export function listMyQuizAttempts() {
  return apiRequest<MyAttemptItem[]>("/quizzes/my-attempts");
}

export type QuizPerQuizState = {
  quizId: string;
  slug: string;
  usedAttempts: number;
  remainingAttempts: number;
  attemptsExhausted: boolean;
  canStart: boolean;
  inProgressAttemptId: string | null;
};

export type QuizStudentState = {
  maxAttemptsPerQuiz: number;
  quizzes: QuizPerQuizState[];
};

export function getQuizStudentState() {
  return apiRequest<QuizStudentState>("/quizzes/student-state");
}

export function getQuizAnswerKey(slug: string) {
  return apiRequest<PublicQuizDetail>(`/quizzes/${slug}/answer-key`);
}
