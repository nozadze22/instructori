import { BadRequestException } from '@nestjs/common';
import { QUIZ_OPTION_COUNT, QUIZ_QUESTION_COUNT } from './quiz.constants';

export type PublishQuestionInput = {
  id: string;
  sortOrder: number;
  prompt: string;
  correctOptionId: string | null;
  options: { id: string; sortOrder: number; text: string }[];
};

export function assertQuizPublishable(questions: PublishQuestionInput[]) {
  if (questions.length !== QUIZ_QUESTION_COUNT) {
    throw new BadRequestException(
      `Quiz must have exactly ${QUIZ_QUESTION_COUNT} questions (found ${questions.length})`,
    );
  }

  const orders = questions.map((q) => q.sortOrder).sort((a, b) => a - b);
  for (let i = 0; i < QUIZ_QUESTION_COUNT; i++) {
    if (orders[i] !== i + 1) {
      throw new BadRequestException(
        `Question sortOrder must be 1..${QUIZ_QUESTION_COUNT} without gaps`,
      );
    }
  }

  for (const question of questions) {
    const prompt = question.prompt?.trim();
    if (!prompt) {
      throw new BadRequestException(
        `Question ${question.sortOrder} is missing a prompt`,
      );
    }

    if (question.options.length !== QUIZ_OPTION_COUNT) {
      throw new BadRequestException(
        `Question ${question.sortOrder} must have exactly ${QUIZ_OPTION_COUNT} options`,
      );
    }

    const optionOrders = question.options
      .map((o) => o.sortOrder)
      .sort((a, b) => a - b);
    for (let i = 0; i < QUIZ_OPTION_COUNT; i++) {
      if (optionOrders[i] !== i) {
        throw new BadRequestException(
          `Question ${question.sortOrder} options must use sortOrder 0..${QUIZ_OPTION_COUNT - 1}`,
        );
      }
    }

    for (const option of question.options) {
      if (!option.text?.trim()) {
        throw new BadRequestException(
          `Question ${question.sortOrder} has an empty option`,
        );
      }
    }

    if (!question.correctOptionId) {
      throw new BadRequestException(
        `Question ${question.sortOrder} has no correct option`,
      );
    }

    const correctBelongs = question.options.some(
      (o) => o.id === question.correctOptionId,
    );
    if (!correctBelongs) {
      throw new BadRequestException(
        `Question ${question.sortOrder} correct option is invalid`,
      );
    }
  }
}

export function computeQuizScore(correctCount: number) {
  const scorePercent = (correctCount / QUIZ_QUESTION_COUNT) * 100;
  return {
    total: QUIZ_QUESTION_COUNT,
    correctCount,
    incorrectCount: QUIZ_QUESTION_COUNT - correctCount,
    scorePercent,
  };
}

export function slugifyQuizTitle(title: string): string {
  const base = title
    .trim()
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\u10a0-\u10ff]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);

  return base || `quiz-${Date.now()}`;
}
