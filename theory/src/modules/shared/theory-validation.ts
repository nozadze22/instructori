import { BadRequestException } from '@nestjs/common';
import { QUESTION_OPTION_COUNT } from './theory.constants';
import type { ExamRuntimeConfig } from './theory-config';

export type QuestionShapeInput = {
  id: string;
  sortOrder: number;
  prompt: string;
  correctOptionId: string | null;
  options: { id: string; sortOrder: number; text: string }[];
};

export function assertQuestionShape(question: QuestionShapeInput, label: string) {
  const prompt = question.prompt?.trim();
  if (!prompt) {
    throw new BadRequestException(`${label}: prompt is required`);
  }

  if (question.options.length !== QUESTION_OPTION_COUNT) {
    throw new BadRequestException(
      `${label}: must have exactly ${QUESTION_OPTION_COUNT} options`,
    );
  }

  const optionOrders = question.options
    .map((o) => o.sortOrder)
    .sort((a, b) => a - b);
  for (let i = 0; i < QUESTION_OPTION_COUNT; i++) {
    if (optionOrders[i] !== i) {
      throw new BadRequestException(
        `${label}: option sortOrder must be 0..${QUESTION_OPTION_COUNT - 1}`,
      );
    }
  }

  for (const option of question.options) {
    if (!option.text?.trim()) {
      throw new BadRequestException(`${label}: empty option text`);
    }
  }

  if (!question.correctOptionId) {
    throw new BadRequestException(`${label}: correct option is required`);
  }

  const correctBelongs = question.options.some(
    (o) => o.id === question.correctOptionId,
  );
  if (!correctBelongs) {
    throw new BadRequestException(`${label}: correct option is invalid`);
  }
}

export function assertTicketPublishable(questions: QuestionShapeInput[]) {
  if (questions.length < 1) {
    throw new BadRequestException('Ticket must have at least one question');
  }

  const orders = questions.map((q) => q.sortOrder).sort((a, b) => a - b);
  for (let i = 0; i < orders.length; i++) {
    if (orders[i] !== i + 1) {
      throw new BadRequestException(
        'Question sortOrder must be 1..n without gaps',
      );
    }
  }

  for (const question of questions) {
    assertQuestionShape(question, `Question ${question.sortOrder}`);
  }
}

export function computeExamScore(
  correctCount: number,
  total: number,
  examConfig: ExamRuntimeConfig,
) {
  const incorrectCount = total - correctCount;
  const scorePercent = total > 0 ? (correctCount / total) * 100 : 0;
  const passed = incorrectCount <= examConfig.maxErrors;

  return {
    total,
    correctCount,
    incorrectCount,
    scorePercent,
    passed,
  };
}

export function shuffleInPlace<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}