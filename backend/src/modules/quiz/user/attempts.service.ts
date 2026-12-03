import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { QuizAttemptStatus, QuizStatus } from '@prisma/client';
import { PrismaService } from '../../../prisma/prisma.service';
import type { AuthUser } from '../../auth/dto/auth-types';
import {
  QUIZ_MAX_ATTEMPTS_PER_USER,
  QUIZ_QUESTION_COUNT,
} from '../shared/quiz.constants';
import {
  parseOptionsSnapshot,
  toAttemptResult,
  toPlayerAttempt,
  toPublicQuizAnswerKey,
} from '../shared/quiz-mappers';
import { computeQuizScore } from '../shared/quiz-validation';

@Injectable()
export class AttemptsService {
  constructor(private readonly prisma: PrismaService) {}

  async start(user: AuthUser, quizId: string) {
    this.assertStudent(user);

    const quiz = await this.prisma.quiz.findUnique({
      where: { id: quizId },
      include: {
        questions: {
          orderBy: { sortOrder: 'asc' },
          include: { options: { orderBy: { sortOrder: 'asc' } } },
        },
      },
    });

    if (!quiz || quiz.status !== QuizStatus.PUBLISHED) {
      throw new NotFoundException('Quiz not found');
    }

    const inProgress = await this.prisma.quizAttempt.findFirst({
      where: {
        userId: user.userId,
        quizId: quiz.id,
        status: QuizAttemptStatus.IN_PROGRESS,
      },
      select: { id: true },
    });
    if (inProgress) {
      throw new BadRequestException(
        'You already have an in-progress attempt for this quiz',
      );
    }

    const attemptCount = await this.prisma.quizAttempt.count({
      where: { userId: user.userId, quizId: quiz.id },
    });
    if (attemptCount >= QUIZ_MAX_ATTEMPTS_PER_USER) {
      throw new BadRequestException('Maximum attempts reached for this quiz');
    }

    if (quiz.questions.length !== QUIZ_QUESTION_COUNT) {
      throw new BadRequestException('Quiz is not ready');
    }

    for (const question of quiz.questions) {
      if (!question.correctOptionId) {
        throw new BadRequestException('Quiz is not ready');
      }
    }

    const attempt = await this.prisma.$transaction(async (tx) => {
      const created = await tx.quizAttempt.create({
        data: {
          quizId: quiz.id,
          userId: user.userId,
          status: QuizAttemptStatus.IN_PROGRESS,
        },
      });

      await tx.attemptAnswer.createMany({
        data: quiz.questions.map((question) => ({
          attemptId: created.id,
          questionId: question.id,
          sortOrder: question.sortOrder,
          promptSnapshot: question.prompt,
          imageUrlSnapshot: question.imageUrl,
          explanationSnapshot: question.explanation,
          optionsSnapshot: question.options.map((option) => ({
            id: option.id,
            sortOrder: option.sortOrder,
            text: option.text,
          })),
          correctOptionIdSnapshot: question.correctOptionId!,
        })),
      });

      return created;
    });

    return this.getAttemptForPlayer(user, attempt.id);
  }

  async getAttemptForPlayer(user: AuthUser, attemptId: string) {
    this.assertStudent(user);
    const attempt = await this.loadOwnedAttempt(user.userId, attemptId);
    if (attempt.status !== QuizAttemptStatus.IN_PROGRESS) {
      throw new BadRequestException('Attempt is already completed');
    }
    return toPlayerAttempt(attempt);
  }

  async saveAnswer(
    user: AuthUser,
    attemptId: string,
    questionId: string,
    selectedOptionId: string,
  ) {
    this.assertStudent(user);
    const attempt = await this.loadOwnedAttempt(user.userId, attemptId);

    if (attempt.status !== QuizAttemptStatus.IN_PROGRESS) {
      throw new BadRequestException('Completed attempts cannot be modified');
    }

    const answer = attempt.answers.find((row) => row.questionId === questionId);
    if (!answer) {
      throw new NotFoundException('Question not found in this attempt');
    }

    const options = parseOptionsSnapshot(answer.optionsSnapshot);
    if (!options.some((option) => option.id === selectedOptionId)) {
      throw new BadRequestException('Invalid option for this question');
    }

    await this.prisma.attemptAnswer.update({
      where: { id: answer.id },
      data: { selectedOptionId },
    });

    return this.getAttemptForPlayer(user, attemptId);
  }

  async submit(user: AuthUser, attemptId: string) {
    this.assertStudent(user);

    return this.prisma.$transaction(async (tx) => {
      const attempt = await tx.quizAttempt.findUnique({
        where: { id: attemptId },
        include: {
          quiz: { select: { id: true, title: true, slug: true } },
          answers: true,
        },
      });

      if (!attempt || attempt.userId !== user.userId) {
        throw new NotFoundException('Attempt not found');
      }

      if (attempt.status === QuizAttemptStatus.COMPLETED) {
        throw new BadRequestException('Attempt already submitted');
      }

      let correctCount = 0;
      for (const answer of attempt.answers) {
        const options = parseOptionsSnapshot(answer.optionsSnapshot);
        if (
          answer.selectedOptionId &&
          !options.some((option) => option.id === answer.selectedOptionId)
        ) {
          throw new BadRequestException('Attempt contains an invalid answer');
        }
        if (
          answer.selectedOptionId &&
          answer.selectedOptionId === answer.correctOptionIdSnapshot
        ) {
          correctCount += 1;
        }
      }

      const scored = computeQuizScore(correctCount);

      const completed = await tx.quizAttempt.update({
        where: { id: attemptId },
        data: {
          status: QuizAttemptStatus.COMPLETED,
          completedAt: new Date(),
          scorePercent: scored.scorePercent,
          correctCount: scored.correctCount,
          incorrectCount: scored.incorrectCount,
        },
        include: {
          quiz: { select: { id: true, title: true, slug: true } },
          answers: true,
        },
      });

      return toAttemptResult(completed);
    });
  }

  async getResult(user: AuthUser, attemptId: string) {
    this.assertStudent(user);
    const attempt = await this.loadOwnedAttempt(user.userId, attemptId);
    if (attempt.status !== QuizAttemptStatus.COMPLETED) {
      throw new BadRequestException('Attempt is not completed yet');
    }
    return toAttemptResult(attempt);
  }

  async listMyAttempts(user: AuthUser) {
    this.assertStudent(user);

    const attempts = await this.prisma.quizAttempt.findMany({
      where: { userId: user.userId },
      orderBy: [{ startedAt: 'desc' }],
      include: {
        quiz: { select: { id: true, title: true, slug: true, status: true } },
      },
    });

    return attempts.map((attempt) => ({
      attemptId: attempt.id,
      quizId: attempt.quizId,
      quizTitle: attempt.quiz.title,
      quizSlug: attempt.quiz.slug,
      quizStatus: attempt.quiz.status,
      status: attempt.status,
      startedAt: attempt.startedAt,
      completedAt: attempt.completedAt,
      scorePercent: attempt.scorePercent,
      correctCount: attempt.correctCount,
      incorrectCount: attempt.incorrectCount,
    }));
  }

  async getStudentState(user: AuthUser) {
    this.assertStudent(user);

    const quizzes = await this.prisma.quiz.findMany({
      where: { status: QuizStatus.PUBLISHED },
      select: { id: true, slug: true },
    });

    const [grouped, inProgressRows] = await Promise.all([
      this.prisma.quizAttempt.groupBy({
        by: ['quizId'],
        where: { userId: user.userId },
        _count: { _all: true },
      }),
      this.prisma.quizAttempt.findMany({
        where: {
          userId: user.userId,
          status: QuizAttemptStatus.IN_PROGRESS,
        },
        select: { id: true, quizId: true },
      }),
    ]);

    const usedByQuiz = new Map(
      grouped.map((row) => [row.quizId, row._count._all]),
    );
    const inProgressByQuiz = new Map(
      inProgressRows.map((row) => [row.quizId, row.id]),
    );

    return {
      maxAttemptsPerQuiz: QUIZ_MAX_ATTEMPTS_PER_USER,
      quizzes: quizzes.map((quiz) => {
        const usedAttempts = usedByQuiz.get(quiz.id) ?? 0;
        const inProgressAttemptId = inProgressByQuiz.get(quiz.id) ?? null;
        const attemptsExhausted = usedAttempts >= QUIZ_MAX_ATTEMPTS_PER_USER;
        return {
          quizId: quiz.id,
          slug: quiz.slug,
          usedAttempts,
          remainingAttempts: Math.max(
            0,
            QUIZ_MAX_ATTEMPTS_PER_USER - usedAttempts,
          ),
          attemptsExhausted,
          canStart:
            !attemptsExhausted && inProgressAttemptId === null,
          inProgressAttemptId,
        };
      }),
    };
  }

  async getAnswerKeyForUser(user: AuthUser, slug: string) {
    this.assertStudent(user);

    const quiz = await this.prisma.quiz.findFirst({
      where: { slug, status: QuizStatus.PUBLISHED },
      include: {
        questions: {
          orderBy: { sortOrder: 'asc' },
          include: {
            options: { orderBy: { sortOrder: 'asc' } },
          },
        },
      },
    });
    if (!quiz) {
      throw new NotFoundException('Quiz not found');
    }

    const attemptCount = await this.prisma.quizAttempt.count({
      where: { userId: user.userId, quizId: quiz.id },
    });
    if (attemptCount < QUIZ_MAX_ATTEMPTS_PER_USER) {
      throw new ForbiddenException(
        'Answer key is available after all attempts are used',
      );
    }

    return toPublicQuizAnswerKey(quiz);
  }

  private assertStudent(user: AuthUser) {
    if (user.role !== 'USER') {
      throw new ForbiddenException('Only students can take quizzes');
    }
  }

  private async loadOwnedAttempt(userId: string, attemptId: string) {
    const attempt = await this.prisma.quizAttempt.findUnique({
      where: { id: attemptId },
      include: {
        quiz: { select: { id: true, title: true, slug: true } },
        answers: true,
      },
    });

    if (!attempt || attempt.userId !== userId) {
      throw new NotFoundException('Attempt not found');
    }

    return attempt;
  }
}
