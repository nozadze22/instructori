import { theoryApiRequest } from "@/lib/theory-api";
import {
  DEFAULT_LICENSE_CATEGORY,
  type LicenseCategoryId,
} from "@/features/quizzes/license-category";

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
  licenseCategory?: LicenseCategoryId;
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
  correctOptionId?: string | null;
  explanation?: string | null;
  options: PlayerOption[];
};

export type PlayerAttempt = {
  attemptId: string;
  quizId: string;
  quizTitle: string;
  quizSlug: string;
  status: "IN_PROGRESS" | "COMPLETED" | "EXPIRED";
  deadlineAt?: string;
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
  passed?: boolean;
  page?: number;
  perPage?: number;
  pageCount?: number;
  itemCount?: number;
  items: AttemptResultItem[];
};

export type MyAttemptItem = {
  attemptId: string;
  quizId: string;
  quizTitle: string;
  quizSlug: string;
  quizStatus?: string;
  licenseCategory?: LicenseCategoryId;
  status: string;
  startedAt: string;
  completedAt: string | null;
  scorePercent: number | null;
  correctCount: number | null;
  incorrectCount: number | null;
  passed?: boolean | null;
};

export type LicenseCategoryInfo = {
  id: LicenseCategoryId;
  label: string;
  shortLabel: string;
  enabled: boolean;
  examReady: boolean;
  questionCount: number;
  ticketCount: number;
  exam: {
    questionCount: number;
    maxErrors: number;
    timeLimitSeconds: number;
  };
};

type TheoryTicketListItem = {
  id: string;
  number: number;
  title: string;
  description: string | null;
  publishedAt: string | null;
  questionCount: number;
  licenseCategory?: LicenseCategoryId;
};

type TheoryTicketDetail = TheoryTicketListItem & {
  questions: PublicQuizQuestion[];
};

function ticketToQuizSummary(ticket: TheoryTicketListItem): PublicQuiz {
  return {
    id: ticket.id,
    title: ticket.title,
    slug: String(ticket.number),
    description: ticket.description,
    publishedAt: ticket.publishedAt,
    questionCount: ticket.questionCount,
    licenseCategory: ticket.licenseCategory,
  };
}

function withLicenseQuery(
  path: string,
  license: LicenseCategoryId = DEFAULT_LICENSE_CATEGORY,
) {
  const sep = path.includes("?") ? "&" : "?";
  return `${path}${sep}license=${encodeURIComponent(license)}`;
}

export function listLicenseCategories() {
  return theoryApiRequest<LicenseCategoryInfo[]>(
    "/public/license-categories",
  );
}

export type PublishedQuizzesPage = {
  page: number;
  perPage: number;
  total: number;
  pageCount: number;
  items: PublicQuiz[];
};

export const THEORY_CATALOG_TICKETS_PER_PAGE = 10;

export function listPublishedQuizzes(
  license: LicenseCategoryId = DEFAULT_LICENSE_CATEGORY,
  page = 1,
  perPage = THEORY_CATALOG_TICKETS_PER_PAGE,
  q?: string,
) {
  const params = new URLSearchParams({
    license,
    page: String(page),
    perPage: String(perPage),
  });
  const trimmedQ = q?.trim();
  if (trimmedQ) params.set("q", trimmedQ);
  return theoryApiRequest<{
    page: number;
    perPage: number;
    total: number;
    pageCount: number;
    items: TheoryTicketListItem[];
  }>(`/public/tickets?${params.toString()}`).then((payload) => ({
    page: payload.page,
    perPage: payload.perPage,
    total: payload.total,
    pageCount: payload.pageCount,
    items: payload.items.map(ticketToQuizSummary),
  }));
}

export function listPracticeQuizzes() {
  return theoryApiRequest<TheoryTicketListItem[]>(
    "/public/practice-quizzes",
  ).then((rows) => rows.map(ticketToQuizSummary));
}

export function getPracticeQuiz(slug: string) {
  const number = Number(slug);
  if (!Number.isFinite(number)) {
    return Promise.reject(new Error("Invalid quiz number"));
  }
  return theoryApiRequest<TheoryTicketDetail>(
    `/public/practice-quizzes/${number}`,
  ).then((ticket) => ({
    ...ticketToQuizSummary(ticket),
    questions: ticket.questions,
  }));
}

export function getPublishedQuiz(
  slug: string,
  license: LicenseCategoryId = DEFAULT_LICENSE_CATEGORY,
) {
  const number = Number(slug);
  if (!Number.isFinite(number)) {
    return Promise.reject(new Error("Invalid ticket number"));
  }
  return theoryApiRequest<TheoryTicketDetail>(
    withLicenseQuery(`/public/tickets/${number}`, license),
  ).then((ticket) => ({
    ...ticketToQuizSummary(ticket),
    canStart: false,
    questions: ticket.questions,
  }));
}

export function startQuizAttempt(
  _quizId?: string,
  license: LicenseCategoryId = DEFAULT_LICENSE_CATEGORY,
) {
  return theoryApiRequest<PlayerAttempt>("/public/exam/start", {
    method: "POST",
    body: JSON.stringify({ licenseCategory: license }),
  });
}

export function abandonQuizExamAttempt(
  license: LicenseCategoryId = DEFAULT_LICENSE_CATEGORY,
) {
  return theoryApiRequest<{ ok: true; abandonedAttemptId: string | null }>(
    "/public/exam/abandon",
    {
      method: "POST",
      body: JSON.stringify({ licenseCategory: license }),
    },
  );
}

export function getQuizAttempt(attemptId: string) {
  return theoryApiRequest<PlayerAttempt>(
    `/public/exam/attempts/${attemptId}`,
  );
}

export function saveQuizAnswer(
  attemptId: string,
  questionId: string,
  selectedOptionId: string,
) {
  return theoryApiRequest<PlayerAttempt>(
    `/public/exam/attempts/${attemptId}/answers/${questionId}`,
    {
      method: "PUT",
      body: JSON.stringify({ selectedOptionId }),
    },
  );
}

export function submitQuizAttempt(attemptId: string) {
  return theoryApiRequest<AttemptResult>(
    `/public/exam/attempts/${attemptId}/submit`,
    {
      method: "POST",
    },
  );
}

export function getQuizAttemptResult(
  attemptId: string,
  opts?: { page?: number; perPage?: number },
) {
  const params = new URLSearchParams();
  if (opts?.page != null) params.set("page", String(opts.page));
  if (opts?.perPage != null) params.set("perPage", String(opts.perPage));
  const query = params.toString();
  return theoryApiRequest<AttemptResult>(
    `/public/exam/attempts/${attemptId}/result${query ? `?${query}` : ""}`,
  );
}

export function listMyQuizAttempts(license?: LicenseCategoryId) {
  const path = license
    ? withLicenseQuery("/exam/my-attempts", license)
    : "/exam/my-attempts";
  return theoryApiRequest<MyAttemptItem[]>(path);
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
  licenseCategory?: LicenseCategoryId;
  examQuestionCount?: number;
  examMaxErrors?: number;
  examTimeLimitSeconds?: number;
  poolQuestionCount?: number;
  canStartExam?: boolean;
  inProgressAttemptId?: string | null;
};

type TheoryStudentState = {
  licenseCategory?: LicenseCategoryId;
  examQuestionCount: number;
  examMaxErrors: number;
  examTimeLimitSeconds: number;
  poolQuestionCount: number;
  canStart: boolean;
  inProgressAttemptId: string | null;
  inProgressDeadlineAt: string | null;
};

export function getQuizStudentState(
  license: LicenseCategoryId = DEFAULT_LICENSE_CATEGORY,
) {
  return theoryApiRequest<TheoryStudentState>(
    withLicenseQuery("/public/exam/state", license),
  ).then(
    (state): QuizStudentState => ({
    maxAttemptsPerQuiz: 0,
    quizzes: [],
    licenseCategory: state.licenseCategory ?? license,
    examQuestionCount: state.examQuestionCount,
    examMaxErrors: state.examMaxErrors,
    examTimeLimitSeconds: state.examTimeLimitSeconds,
    poolQuestionCount: state.poolQuestionCount,
    canStartExam: state.canStart,
    inProgressAttemptId: state.inProgressAttemptId,
    }),
  );
}

export function getQuizAnswerKey(
  slug: string,
  practice = false,
  license: LicenseCategoryId = DEFAULT_LICENSE_CATEGORY,
) {
  return practice
    ? getPracticeQuiz(slug)
    : getPublishedQuiz(slug, license);
}
