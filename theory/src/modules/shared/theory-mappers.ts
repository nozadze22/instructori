import type { Prisma } from '@prisma/client';
import { EXAM_SLUG, EXAM_TITLE } from './theory.constants';
import { normalizeTheoryImageUrl } from './theory-image-url';

export type OptionSnapshot = {
  id: string;
  sortOrder: number;
  text: string;
};

export function parseOptionsSnapshot(value: Prisma.JsonValue): OptionSnapshot[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((row) => {
      if (!row || typeof row !== 'object') return null;
      const record = row as Record<string, unknown>;
      if (
        typeof record.id !== 'string' ||
        typeof record.sortOrder !== 'number' ||
        typeof record.text !== 'string'
      ) {
        return null;
      }
      return {
        id: record.id,
        sortOrder: record.sortOrder,
        text: record.text,
      };
    })
    .filter((row): row is OptionSnapshot => row != null)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export function toTicketListItem(ticket: {
  id: string;
  number: number;
  title: string;
  description: string | null;
  publishedAt: Date | null;
  licenseCategory?: string;
  _count: { questions: number };
}) {
  return {
    id: ticket.id,
    number: ticket.number,
    title: ticket.title,
    description: ticket.description,
    publishedAt: ticket.publishedAt,
    licenseCategory: ticket.licenseCategory ?? 'B',
    questionCount: ticket._count.questions,
  };
}

export function toTicketStudyDetail(ticket: {
  id: string;
  number: number;
  title: string;
  description: string | null;
  publishedAt: Date | null;
  licenseCategory?: string;
  questions: {
    id: string;
    sourceId: string | null;
    sortOrder: number;
    prompt: string;
    imageUrl: string | null;
    explanation: string | null;
    correctOptionId: string | null;
    options: { id: string; sortOrder: number; text: string }[];
  }[];
}) {
  return {
    id: ticket.id,
    number: ticket.number,
    title: ticket.title,
    description: ticket.description,
    publishedAt: ticket.publishedAt,
    licenseCategory: ticket.licenseCategory ?? 'B',
    questionCount: ticket.questions.length,
    questions: ticket.questions
      .slice()
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((question) => ({
        questionId: question.id,
        sortOrder: question.sortOrder,
        prompt: question.prompt,
        imageUrl: normalizeTheoryImageUrl(
          question.imageUrl,
          question.sourceId,
        ),
        correctOptionId: question.correctOptionId,
        explanation: question.explanation,
        options: question.options
          .slice()
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((option) => ({
            id: option.id,
            text: option.text,
            sortOrder: option.sortOrder,
          })),
      })),
  };
}

export function toAdminTicketDetail(ticket: {
  id: string;
  number: number;
  title: string;
  description: string | null;
  status: string;
  licenseCategory?: string;
  category?: string;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  questions: {
    id: string;
    sourceId: string | null;
    sortOrder: number;
    prompt: string;
    imageUrl: string | null;
    explanation: string | null;
    correctOptionId: string | null;
    options: { id: string; sortOrder: number; text: string }[];
  }[];
}) {
  return {
    id: ticket.id,
    number: ticket.number,
    title: ticket.title,
    description: ticket.description,
    status: ticket.status,
    category: ticket.category ?? 'THEORY',
    licenseCategory: ticket.licenseCategory ?? 'B',
    publishedAt: ticket.publishedAt,
    createdAt: ticket.createdAt,
    updatedAt: ticket.updatedAt,
    questions: ticket.questions
      .slice()
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((question) => ({
        id: question.id,
        sortOrder: question.sortOrder,
        prompt: question.prompt,
        imageUrl: normalizeTheoryImageUrl(
          question.imageUrl,
          question.sourceId,
        ),
        explanation: question.explanation,
        correctOptionId: question.correctOptionId,
        options: question.options
          .slice()
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((option) => ({
            id: option.id,
            sortOrder: option.sortOrder,
            text: option.text,
            isCorrect: option.id === question.correctOptionId,
          })),
      })),
  };
}

export function toPlayerAttempt(
  attempt: {
    id: string;
    status: string;
    deadlineAt: Date;
    answers: {
      questionId: string;
      sortOrder: number;
      promptSnapshot: string;
      imageUrlSnapshot: string | null;
      explanationSnapshot: string | null;
      optionsSnapshot: Prisma.JsonValue;
      correctOptionIdSnapshot: string;
      selectedOptionId: string | null;
    }[];
  },
  total: number,
) {
  return {
    attemptId: attempt.id,
    quizId: EXAM_SLUG,
    quizTitle: EXAM_TITLE,
    quizSlug: EXAM_SLUG,
    status: attempt.status,
    deadlineAt: attempt.deadlineAt,
    total,
    answeredCount: attempt.answers.filter((a) => a.selectedOptionId).length,
    questions: attempt.answers
      .slice()
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((answer) => ({
          questionId: answer.questionId,
          sortOrder: answer.sortOrder,
          prompt: answer.promptSnapshot,
          imageUrl: answer.imageUrlSnapshot,
          selectedOptionId: answer.selectedOptionId,
          /** სწავლის სიმულაცია — UI-ში მაშინვე ფიდბექისთვის. */
          correctOptionId: answer.correctOptionIdSnapshot,
          explanation: answer.explanationSnapshot,
          options: parseOptionsSnapshot(answer.optionsSnapshot).map(
            (option) => ({
              id: option.id,
              text: option.text,
              sortOrder: option.sortOrder,
            }),
          ),
        })),
  };
}

export type AttemptResultPagination = {
  page?: number;
  perPage?: number;
};

export function toAttemptResult(
  attempt: {
    id: string;
    status: string;
    scorePercent: number | null;
    correctCount: number | null;
    incorrectCount: number | null;
    passed: boolean | null;
    completedAt: Date | null;
    answers: {
      questionId: string;
      sortOrder: number;
      promptSnapshot: string;
      imageUrlSnapshot: string | null;
      explanationSnapshot: string | null;
      optionsSnapshot: Prisma.JsonValue;
      correctOptionIdSnapshot: string;
      selectedOptionId: string | null;
    }[];
  },
  total: number,
  pagination?: AttemptResultPagination,
) {
  const allItems = attempt.answers
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((answer) => {
      const isCorrect =
        answer.selectedOptionId != null &&
        answer.selectedOptionId === answer.correctOptionIdSnapshot;
      return {
        questionId: answer.questionId,
        sortOrder: answer.sortOrder,
        prompt: answer.promptSnapshot,
        imageUrl: answer.imageUrlSnapshot,
        explanation: answer.explanationSnapshot,
        selectedOptionId: answer.selectedOptionId,
        correctOptionId: answer.correctOptionIdSnapshot,
        isCorrect,
        options: parseOptionsSnapshot(answer.optionsSnapshot),
      };
    });

  const itemCount = allItems.length;
  const paginate =
    pagination?.page != null || pagination?.perPage != null;
  const safePerPage = paginate
    ? Math.min(50, Math.max(1, Math.floor(pagination?.perPage ?? 10)))
    : Math.max(1, itemCount || 1);
  const pageCount = Math.max(1, Math.ceil(itemCount / safePerPage));
  const safePage = Math.min(
    pageCount,
    Math.max(1, Math.floor(pagination?.page ?? 1)),
  );
  const start = (safePage - 1) * safePerPage;
  const items = paginate
    ? allItems.slice(start, start + safePerPage)
    : allItems;

  return {
    attemptId: attempt.id,
    quizId: EXAM_SLUG,
    quizTitle: EXAM_TITLE,
    quizSlug: EXAM_SLUG,
    status: attempt.status,
    completedAt: attempt.completedAt,
    total,
    correctCount: attempt.correctCount ?? 0,
    incorrectCount: attempt.incorrectCount ?? total,
    scorePercent: attempt.scorePercent ?? 0,
    passed: attempt.passed ?? false,
    page: paginate ? safePage : 1,
    perPage: paginate ? safePerPage : itemCount || 1,
    pageCount: paginate ? pageCount : 1,
    itemCount,
    items,
  };
}