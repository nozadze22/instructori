import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ExamAttemptStatus,
  LicenseCategory,
  TicketCategory,
  TicketStatus,
} from '@prisma/client';
import type { AuthUser } from '../../auth/auth-types';
import { PrismaService } from '../../prisma/prisma.service';
import { DEFAULT_LICENSE_CATEGORY } from '../shared/theory.constants';
import { readExamConfig } from '../shared/theory-config';
import {
  parseOptionsSnapshot,
  toAttemptResult,
  toPlayerAttempt,
} from '../shared/theory-mappers';
import {
  computeExamScore,
  shuffleInPlace,
} from '../shared/theory-validation';

@Injectable()
export class ExamService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async start(
    user: AuthUser,
    licenseCategory: LicenseCategory = DEFAULT_LICENSE_CATEGORY,
  ) {
    this.assertStudent(user);
    return this.startForOwner(user.userId, licenseCategory);
  }

  async abandonInProgressForOwner(
    ownerUserId: string,
    licenseCategory: LicenseCategory = DEFAULT_LICENSE_CATEGORY,
  ) {
    await this.closeExpiredInProgressAttempts(ownerUserId);

    const inProgress = await this.prisma.examAttempt.findFirst({
      where: {
        userId: ownerUserId,
        status: ExamAttemptStatus.IN_PROGRESS,
        licenseCategory,
      },
      select: { id: true },
    });

    if (!inProgress) {
      return { ok: true as const, abandonedAttemptId: null as string | null };
    }

    await this.submitForOwner(ownerUserId, inProgress.id);

    return { ok: true as const, abandonedAttemptId: inProgress.id };
  }

  async startForOwner(
    ownerUserId: string,
    licenseCategory: LicenseCategory = DEFAULT_LICENSE_CATEGORY,
  ) {
    await this.closeExpiredInProgressAttempts(ownerUserId);

    const examConfig = readExamConfig(this.config, licenseCategory);

    const inProgress = await this.prisma.examAttempt.findFirst({
      where: {
        userId: ownerUserId,
        status: ExamAttemptStatus.IN_PROGRESS,
      },
      select: { id: true, licenseCategory: true },
    });
    if (inProgress) {
      throw new BadRequestException(
        'You already have an in-progress exam attempt',
      );
    }

    const pool = await this.loadExamQuestionPool(licenseCategory);
    if (pool.length < examConfig.questionCount) {
      throw new BadRequestException('Exam question pool is not ready');
    }

    const picked = shuffleInPlace([...pool]).slice(0, examConfig.questionCount);
    const startedAt = new Date();
    const deadlineAt = new Date(
      startedAt.getTime() + examConfig.timeLimitSeconds * 1000,
    );

    const attempt = await this.prisma.$transaction(async (tx) => {
      const created = await tx.examAttempt.create({
        data: {
          userId: ownerUserId,
          licenseCategory,
          status: ExamAttemptStatus.IN_PROGRESS,
          startedAt,
          deadlineAt,
        },
      });

      await tx.examAnswer.createMany({
        data: picked.map((question, index) => ({
          attemptId: created.id,
          questionId: question.id,
          sortOrder: index + 1,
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

    return this.getAttemptForOwner(ownerUserId, attempt.id);
  }

  async getAttemptForPlayer(user: AuthUser, attemptId: string) {
    this.assertStudent(user);
    return this.getAttemptForOwner(user.userId, attemptId);
  }

  async getAttemptForOwner(ownerUserId: string, attemptId: string) {
    const attempt = await this.loadOwnedAttempt(ownerUserId, attemptId);

    if (
      attempt.status === ExamAttemptStatus.IN_PROGRESS &&
      new Date() > attempt.deadlineAt
    ) {
      await this.submitForOwner(ownerUserId, attemptId);
      throw new BadRequestException('Exam time has expired');
    }

    if (attempt.status !== ExamAttemptStatus.IN_PROGRESS) {
      throw new BadRequestException('Attempt is already completed');
    }

    const examConfig = readExamConfig(this.config, attempt.licenseCategory);
    return toPlayerAttempt(attempt, examConfig.questionCount);
  }

  async saveAnswer(
    user: AuthUser,
    attemptId: string,
    questionId: string,
    selectedOptionId: string,
  ) {
    this.assertStudent(user);
    return this.saveAnswerForOwner(
      user.userId,
      attemptId,
      questionId,
      selectedOptionId,
    );
  }

  async saveAnswerForOwner(
    ownerUserId: string,
    attemptId: string,
    questionId: string,
    selectedOptionId: string,
  ) {
    const attempt = await this.loadOwnedAttempt(ownerUserId, attemptId);
    this.assertInProgress(attempt);
    this.assertNotExpired(attempt);

    const answer = attempt.answers.find((row) => row.questionId === questionId);
    if (!answer) {
      throw new NotFoundException('Question not found in this attempt');
    }

    const options = parseOptionsSnapshot(answer.optionsSnapshot);
    if (!options.some((option) => option.id === selectedOptionId)) {
      throw new BadRequestException('Invalid option for this question');
    }

    if (answer.selectedOptionId) {
      if (answer.selectedOptionId === selectedOptionId) {
        return this.getAttemptForOwner(ownerUserId, attemptId);
      }
      throw new BadRequestException('Answer for this question is already locked');
    }

    await this.prisma.examAnswer.update({
      where: { id: answer.id },
      data: { selectedOptionId },
    });

    return this.getAttemptForOwner(ownerUserId, attemptId);
  }

  async submit(user: AuthUser, attemptId: string) {
    this.assertStudent(user);
    return this.submitForOwner(user.userId, attemptId);
  }

  async submitForOwner(ownerUserId: string, attemptId: string) {
    return this.prisma.$transaction(async (tx) => {
      const attempt = await tx.examAttempt.findUnique({
        where: { id: attemptId },
        include: { answers: true },
      });

      if (!attempt || attempt.userId !== ownerUserId) {
        throw new NotFoundException('Attempt not found');
      }

      const examConfig = readExamConfig(this.config, attempt.licenseCategory);

      if (attempt.status === ExamAttemptStatus.COMPLETED) {
        throw new BadRequestException('Attempt already submitted');
      }

      const expired = new Date() > attempt.deadlineAt;
      if (expired && attempt.status === ExamAttemptStatus.IN_PROGRESS) {
        const completed = await tx.examAttempt.update({
          where: { id: attemptId },
          data: {
            status: ExamAttemptStatus.EXPIRED,
            completedAt: new Date(),
            correctCount: 0,
            incorrectCount: examConfig.questionCount,
            scorePercent: 0,
            passed: false,
          },
          include: { answers: true },
        });
        return toAttemptResult(completed, examConfig.questionCount);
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

      const scored = computeExamScore(
        correctCount,
        examConfig.questionCount,
        examConfig,
      );

      const completed = await tx.examAttempt.update({
        where: { id: attemptId },
        data: {
          status: ExamAttemptStatus.COMPLETED,
          completedAt: new Date(),
          scorePercent: scored.scorePercent,
          correctCount: scored.correctCount,
          incorrectCount: scored.incorrectCount,
          passed: scored.passed,
        },
        include: { answers: true },
      });

      return toAttemptResult(completed, examConfig.questionCount);
    });
  }

  async getResult(
    user: AuthUser,
    attemptId: string,
    pagination?: { page?: number; perPage?: number },
  ) {
    this.assertStudent(user);
    return this.getResultForOwner(user.userId, attemptId, pagination);
  }

  async getResultForOwner(
    ownerUserId: string,
    attemptId: string,
    pagination?: { page?: number; perPage?: number },
  ) {
    const attempt = await this.loadOwnedAttempt(ownerUserId, attemptId);
    const examConfig = readExamConfig(this.config, attempt.licenseCategory);

    if (
      attempt.status !== ExamAttemptStatus.COMPLETED &&
      attempt.status !== ExamAttemptStatus.EXPIRED
    ) {
      throw new BadRequestException('Attempt is not completed yet');
    }

    return toAttemptResult(attempt, examConfig.questionCount, pagination);
  }

  async listMyAttempts(user: AuthUser, licenseCategory?: LicenseCategory) {
    this.assertStudent(user);

    const attempts = await this.prisma.examAttempt.findMany({
      where: {
        userId: user.userId,
        ...(licenseCategory ? { licenseCategory } : {}),
      },
      orderBy: { startedAt: 'desc' },
    });

    return attempts.map((attempt) => {
      const examConfig = readExamConfig(this.config, attempt.licenseCategory);
      return {
        attemptId: attempt.id,
        quizId: 'exam',
        quizTitle: 'თეორიის გამოცდა',
        quizSlug: 'exam',
        licenseCategory: attempt.licenseCategory,
        status: attempt.status,
        startedAt: attempt.startedAt,
        completedAt: attempt.completedAt,
        deadlineAt: attempt.deadlineAt,
        scorePercent: attempt.scorePercent,
        correctCount: attempt.correctCount,
        incorrectCount: attempt.incorrectCount,
        passed: attempt.passed,
        total: examConfig.questionCount,
      };
    });
  }

  async getStudentState(
    user: AuthUser,
    licenseCategory: LicenseCategory = DEFAULT_LICENSE_CATEGORY,
  ) {
    this.assertStudent(user);
    return this.getExamStateForOwner(user.userId, licenseCategory);
  }

  async getExamStateForOwner(
    ownerUserId: string,
    licenseCategory: LicenseCategory = DEFAULT_LICENSE_CATEGORY,
  ) {
    await this.closeExpiredInProgressAttempts(ownerUserId);

    const examConfig = readExamConfig(this.config, licenseCategory);

    const poolSize = await this.prisma.question.count({
      where: {
        correctOptionId: { not: null },
        ticket: {
          status: TicketStatus.PUBLISHED,
          category: TicketCategory.THEORY,
          licenseCategory,
        },
      },
    });

    const inProgress = await this.prisma.examAttempt.findFirst({
      where: {
        userId: ownerUserId,
        status: ExamAttemptStatus.IN_PROGRESS,
      },
      select: { id: true, deadlineAt: true, licenseCategory: true },
    });

    const inProgressForLicense =
      inProgress && inProgress.licenseCategory === licenseCategory
        ? inProgress
        : null;

    return {
      licenseCategory,
      examQuestionCount: examConfig.questionCount,
      examMaxErrors: examConfig.maxErrors,
      examTimeLimitSeconds: examConfig.timeLimitSeconds,
      poolQuestionCount: poolSize,
      canStart:
        poolSize >= examConfig.questionCount && !inProgressForLicense,
      inProgressAttemptId: inProgressForLicense?.id ?? null,
      inProgressDeadlineAt: inProgressForLicense?.deadlineAt ?? null,
      blockingInProgressAttemptId:
        inProgress && inProgress.licenseCategory !== licenseCategory
          ? inProgress.id
          : null,
    };
  }

  private async loadExamQuestionPool(licenseCategory: LicenseCategory) {
    return this.prisma.question.findMany({
      where: {
        correctOptionId: { not: null },
        ticket: {
          status: TicketStatus.PUBLISHED,
          category: TicketCategory.THEORY,
          licenseCategory,
        },
      },
      include: { options: { orderBy: { sortOrder: 'asc' } } },
    });
  }

  private assertStudent(user: AuthUser) {
    if (user.role !== 'USER') {
      throw new ForbiddenException('Only students can take the theory exam');
    }
  }

  private assertInProgress(attempt: { status: ExamAttemptStatus }) {
    if (attempt.status !== ExamAttemptStatus.IN_PROGRESS) {
      throw new BadRequestException('Completed attempts cannot be modified');
    }
  }

  private assertNotExpired(attempt: {
    deadlineAt: Date;
    status: ExamAttemptStatus;
  }) {
    if (
      attempt.status === ExamAttemptStatus.IN_PROGRESS &&
      new Date() > attempt.deadlineAt
    ) {
      throw new BadRequestException('Exam time has expired');
    }
  }

  private async closeExpiredInProgressAttempts(ownerUserId: string) {
    const expired = await this.prisma.examAttempt.findMany({
      where: {
        userId: ownerUserId,
        status: ExamAttemptStatus.IN_PROGRESS,
        deadlineAt: { lt: new Date() },
      },
      select: { id: true },
    });

    for (const row of expired) {
      try {
        await this.submitForOwner(ownerUserId, row.id);
      } catch {
        /* best-effort — stale row must not block new exams */
      }
    }
  }

  private async loadOwnedAttempt(userId: string, attemptId: string) {
    const attempt = await this.prisma.examAttempt.findUnique({
      where: { id: attemptId },
      include: { answers: true },
    });

    if (!attempt || attempt.userId !== userId) {
      throw new NotFoundException('Attempt not found');
    }

    return attempt;
  }
}
