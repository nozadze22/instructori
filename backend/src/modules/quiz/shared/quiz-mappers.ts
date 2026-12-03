import type { Prisma } from '@prisma/client';
import { QUIZ_QUESTION_COUNT } from './quiz.constants';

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

export function toPublicQuiz(quiz: {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  publishedAt: Date | null;
}) {
  return {
    id: quiz.id,
    title: quiz.title,
    slug: quiz.slug,
    description: quiz.description,
    publishedAt: quiz.publishedAt,
    questionCount: QUIZ_QUESTION_COUNT,
  };
}

/** Published quiz payload for everyone — no correct answers or explanations. */
export function toPublicQuizDetail(quiz: {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  publishedAt: Date | null;
  questions: {
    id: string;
    sortOrder: number;
    prompt: string;
    imageUrl: string | null;
    options: {
      id: string;
      sortOrder: number;
      text: string;
    }[];
  }[];
}) {
  return {
    ...toPublicQuiz(quiz),
    canStart: true,
    questions: quiz.questions
      .slice()
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((question) => ({
        questionId: question.id,
        sortOrder: question.sortOrder,
        prompt: question.prompt,
        imageUrl: question.imageUrl,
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

/** After max attempts — student may view questions with correct answers. */
export function toPublicQuizAnswerKey(quiz: {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  publishedAt: Date | null;
  questions: {
    id: string;
    sortOrder: number;
    prompt: string;
    imageUrl: string | null;
    explanation: string | null;
    correctOptionId: string | null;
    options: {
      id: string;
      sortOrder: number;
      text: string;
    }[];
  }[];
}) {
  return {
    ...toPublicQuiz(quiz),
    canStart: false,
    questions: quiz.questions
      .slice()
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((question) => ({
        questionId: question.id,
        sortOrder: question.sortOrder,
        prompt: question.prompt,
        imageUrl: question.imageUrl,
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

export function toAdminQuizDetail(quiz: {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  status: string;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  questions: {
    id: string;
    sortOrder: number;
    prompt: string;
    imageUrl: string | null;
    explanation: string | null;
    correctOptionId: string | null;
    options: {
      id: string;
      sortOrder: number;
      text: string;
    }[];
  }[];
}) {
  return {
    id: quiz.id,
    title: quiz.title,
    slug: quiz.slug,
    description: quiz.description,
    status: quiz.status,
    publishedAt: quiz.publishedAt,
    createdAt: quiz.createdAt,
    updatedAt: quiz.updatedAt,
    questions: quiz.questions
      .slice()
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((question) => ({
        id: question.id,
        sortOrder: question.sortOrder,
        prompt: question.prompt,
        imageUrl: question.imageUrl,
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

export function toPlayerAttempt(attempt: {
  id: string;
  status: string;
  quizId: string;
  quiz: { title: string; slug: string };
  answers: {
    questionId: string;
    sortOrder: number;
    promptSnapshot: string;
    imageUrlSnapshot: string | null;
    optionsSnapshot: Prisma.JsonValue;
    selectedOptionId: string | null;
  }[];
}) {
  return {
    attemptId: attempt.id,
    quizId: attempt.quizId,
    quizTitle: attempt.quiz.title,
    quizSlug: attempt.quiz.slug,
    status: attempt.status,
    total: QUIZ_QUESTION_COUNT,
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
        options: parseOptionsSnapshot(answer.optionsSnapshot).map((option) => ({
          id: option.id,
          text: option.text,
          sortOrder: option.sortOrder,
        })),
      })),
  };
}

export function toAttemptResult(attempt: {
  id: string;
  quizId: string;
  quiz: { title: string; slug: string };
  status: string;
  scorePercent: number | null;
  correctCount: number | null;
  incorrectCount: number | null;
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
}) {
  const items = attempt.answers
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

  return {
    attemptId: attempt.id,
    quizId: attempt.quizId,
    quizTitle: attempt.quiz.title,
    quizSlug: attempt.quiz.slug,
    status: attempt.status,
    completedAt: attempt.completedAt,
    total: QUIZ_QUESTION_COUNT,
    correctCount: attempt.correctCount ?? 0,
    incorrectCount: attempt.incorrectCount ?? QUIZ_QUESTION_COUNT,
    scorePercent: attempt.scorePercent ?? 0,
    items,
  };
}
