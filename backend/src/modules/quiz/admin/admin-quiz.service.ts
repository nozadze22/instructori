import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, QuizStatus } from '@prisma/client';
import { PrismaService } from '../../../prisma/prisma.service';
import { S3StorageService } from '../../../storage/s3-storage.service';
import type { UploadedImageFile } from '../../../storage/uploaded-image.type';
import { QUIZ_OPTION_COUNT, QUIZ_QUESTION_COUNT } from '../shared/quiz.constants';
import { toAdminQuizDetail } from '../shared/quiz-mappers';
import {
  assertQuizPublishable,
  slugifyQuizTitle,
} from '../shared/quiz-validation';
import type {
  CreateQuestionDto,
  CreateQuizDto,
  UpdateQuestionDto,
  UpdateQuizDto,
} from './dto/admin-quiz.dto';

const questionInclude = {
  options: { orderBy: { sortOrder: 'asc' as const } },
} satisfies Prisma.QuestionInclude;

const quizDetailInclude = {
  questions: {
    orderBy: { sortOrder: 'asc' as const },
    include: questionInclude,
  },
} satisfies Prisma.QuizInclude;

@Injectable()
export class AdminQuizService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: S3StorageService,
  ) {}

  list() {
    return this.prisma.quiz.findMany({
      orderBy: [{ updatedAt: 'desc' }],
      include: {
        _count: { select: { questions: true, attempts: true } },
      },
    });
  }

  async getById(id: string) {
    const quiz = await this.prisma.quiz.findUnique({
      where: { id },
      include: quizDetailInclude,
    });
    if (!quiz) throw new NotFoundException('Quiz not found');
    return toAdminQuizDetail(quiz);
  }

  async create(dto: CreateQuizDto) {
    const slug = await this.uniqueSlug(slugifyQuizTitle(dto.title));
    const quiz = await this.prisma.quiz.create({
      data: {
        title: dto.title.trim(),
        description: dto.description?.trim() || null,
        slug,
        status: QuizStatus.DRAFT,
      },
      include: quizDetailInclude,
    });
    return toAdminQuizDetail(quiz);
  }

  async update(id: string, dto: UpdateQuizDto) {
    const quiz = await this.requireQuiz(id);
    if (quiz.status === QuizStatus.ARCHIVED) {
      throw new BadRequestException('Archived quizzes cannot be edited');
    }

    let slug = quiz.slug;
    if (dto.slug?.trim()) {
      slug = await this.uniqueSlug(slugifyQuizTitle(dto.slug), id);
    } else if (dto.title?.trim() && dto.title.trim() !== quiz.title) {
      slug = await this.uniqueSlug(slugifyQuizTitle(dto.title), id);
    }

    const updated = await this.prisma.quiz.update({
      where: { id },
      data: {
        title: dto.title?.trim() ?? undefined,
        description:
          dto.description === undefined
            ? undefined
            : dto.description?.trim() || null,
        slug,
      },
      include: quizDetailInclude,
    });
    return toAdminQuizDetail(updated);
  }

  async publish(id: string) {
    const quiz = await this.prisma.quiz.findUnique({
      where: { id },
      include: quizDetailInclude,
    });
    if (!quiz) throw new NotFoundException('Quiz not found');
    if (quiz.status === QuizStatus.ARCHIVED) {
      throw new BadRequestException('Archived quizzes cannot be published');
    }

    assertQuizPublishable(
      quiz.questions.map((q) => ({
        id: q.id,
        sortOrder: q.sortOrder,
        prompt: q.prompt,
        correctOptionId: q.correctOptionId,
        options: q.options.map((o) => ({
          id: o.id,
          sortOrder: o.sortOrder,
          text: o.text,
        })),
      })),
    );

    const updated = await this.prisma.quiz.update({
      where: { id },
      data: {
        status: QuizStatus.PUBLISHED,
        publishedAt: quiz.publishedAt ?? new Date(),
      },
      include: quizDetailInclude,
    });
    return toAdminQuizDetail(updated);
  }

  async archive(id: string) {
    await this.requireQuiz(id);
    const updated = await this.prisma.quiz.update({
      where: { id },
      data: { status: QuizStatus.ARCHIVED },
      include: quizDetailInclude,
    });
    return toAdminQuizDetail(updated);
  }

  async remove(id: string) {
    await this.requireQuiz(id);

    await this.prisma.$transaction(async (tx) => {
      // AttemptAnswer → Question is Restrict; wipe attempts first.
      await tx.quizAttempt.deleteMany({ where: { quizId: id } });
      await tx.question.updateMany({
        where: { quizId: id },
        data: { correctOptionId: null },
      });
      await tx.quiz.delete({ where: { id } });
    });

    return { ok: true };
  }

  async addQuestion(quizId: string, dto: CreateQuestionDto) {
    const quiz = await this.requireQuiz(quizId);
    this.assertEditable(quiz.status);

    const count = await this.prisma.question.count({ where: { quizId } });
    if (count >= QUIZ_QUESTION_COUNT) {
      throw new BadRequestException(
        `Quiz already has ${QUIZ_QUESTION_COUNT} questions`,
      );
    }

    this.assertOptionsShape(dto.options);

    const sortOrder =
      dto.sortOrder ??
      (await this.nextSortOrder(quizId));

    if (sortOrder < 1 || sortOrder > QUIZ_QUESTION_COUNT) {
      throw new BadRequestException('Invalid sortOrder');
    }

    const existing = await this.prisma.question.findUnique({
      where: { quizId_sortOrder: { quizId, sortOrder } },
    });
    if (existing) {
      throw new BadRequestException(`sortOrder ${sortOrder} is already used`);
    }

    const correctSort =
      dto.correctOptionSortOrder ??
      dto.options.find((o) => o.sortOrder === 0)?.sortOrder ??
      0;

    const question = await this.prisma.$transaction(async (tx) => {
      const created = await tx.question.create({
        data: {
          quizId,
          sortOrder,
          prompt: dto.prompt.trim(),
          explanation: dto.explanation?.trim() || null,
          options: {
            create: dto.options.map((option) => ({
              sortOrder: option.sortOrder,
              text: option.text.trim(),
            })),
          },
        },
        include: questionInclude,
      });

      const correct = created.options.find((o) => o.sortOrder === correctSort);
      if (!correct) {
        throw new BadRequestException('correctOptionSortOrder is invalid');
      }

      return tx.question.update({
        where: { id: created.id },
        data: { correctOptionId: correct.id },
        include: questionInclude,
      });
    });

    return this.mapQuestion(question);
  }

  async updateQuestion(
    quizId: string,
    questionId: string,
    dto: UpdateQuestionDto,
  ) {
    const quiz = await this.requireQuiz(quizId);
    this.assertEditable(quiz.status);
    const question = await this.requireQuestion(quizId, questionId);

    if (dto.options) {
      this.assertOptionsShape(dto.options);
    }

    if (dto.sortOrder != null && dto.sortOrder !== question.sortOrder) {
      const clash = await this.prisma.question.findUnique({
        where: {
          quizId_sortOrder: { quizId, sortOrder: dto.sortOrder },
        },
      });
      if (clash) {
        throw new BadRequestException(
          `sortOrder ${dto.sortOrder} is already used`,
        );
      }
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      if (dto.options) {
        // Clear correct pointer before replacing options (FK)
        await tx.question.update({
          where: { id: questionId },
          data: { correctOptionId: null },
        });
        await tx.questionOption.deleteMany({ where: { questionId } });
        await tx.questionOption.createMany({
          data: dto.options.map((option) => ({
            questionId,
            sortOrder: option.sortOrder,
            text: option.text.trim(),
          })),
        });
      }

      const next = await tx.question.update({
        where: { id: questionId },
        data: {
          sortOrder: dto.sortOrder,
          prompt: dto.prompt?.trim(),
          explanation:
            dto.explanation === undefined
              ? undefined
              : dto.explanation?.trim() || null,
        },
        include: questionInclude,
      });

      let correctOptionId = next.correctOptionId;
      if (dto.correctOptionId) {
        const match = next.options.find((o) => o.id === dto.correctOptionId);
        if (!match) {
          throw new BadRequestException('correctOptionId is invalid');
        }
        correctOptionId = match.id;
      } else if (dto.correctOptionSortOrder != null) {
        const match = next.options.find(
          (o) => o.sortOrder === dto.correctOptionSortOrder,
        );
        if (!match) {
          throw new BadRequestException('correctOptionSortOrder is invalid');
        }
        correctOptionId = match.id;
      } else if (dto.options && !correctOptionId) {
        const first = next.options.find((o) => o.sortOrder === 0) ?? next.options[0];
        correctOptionId = first?.id ?? null;
      }

      if (correctOptionId !== next.correctOptionId) {
        return tx.question.update({
          where: { id: questionId },
          data: { correctOptionId },
          include: questionInclude,
        });
      }

      return next;
    });

    return this.mapQuestion(updated);
  }

  async deleteQuestion(quizId: string, questionId: string) {
    const quiz = await this.requireQuiz(quizId);
    this.assertEditable(quiz.status);
    await this.requireQuestion(quizId, questionId);

    // AttemptAnswer uses Restrict on question — block delete if used in attempts
    const used = await this.prisma.attemptAnswer.count({
      where: { questionId },
    });
    if (used > 0) {
      throw new BadRequestException(
        'Cannot delete a question that appears in existing attempts',
      );
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.question.update({
        where: { id: questionId },
        data: { correctOptionId: null },
      });
      await tx.question.delete({ where: { id: questionId } });
    });

    return { ok: true };
  }

  async setCorrectOption(
    quizId: string,
    questionId: string,
    optionId: string,
  ) {
    const quiz = await this.requireQuiz(quizId);
    this.assertEditable(quiz.status);
    await this.requireQuestion(quizId, questionId);

    const option = await this.prisma.questionOption.findFirst({
      where: { id: optionId, questionId },
    });
    if (!option) {
      throw new BadRequestException('Option does not belong to this question');
    }

    const updated = await this.prisma.question.update({
      where: { id: questionId },
      data: { correctOptionId: optionId },
      include: questionInclude,
    });
    return this.mapQuestion(updated);
  }

  async uploadQuestionImage(
    quizId: string,
    questionId: string,
    file: UploadedImageFile,
  ) {
    const quiz = await this.requireQuiz(quizId);
    this.assertEditable(quiz.status);
    await this.requireQuestion(quizId, questionId);

    const imageUrl = await this.storage.uploadQuizQuestionImage(quizId, file);
    const updated = await this.prisma.question.update({
      where: { id: questionId },
      data: { imageUrl },
      include: questionInclude,
    });
    return this.mapQuestion(updated);
  }

  async removeQuestionImage(quizId: string, questionId: string) {
    const quiz = await this.requireQuiz(quizId);
    this.assertEditable(quiz.status);
    await this.requireQuestion(quizId, questionId);

    const updated = await this.prisma.question.update({
      where: { id: questionId },
      data: { imageUrl: null },
      include: questionInclude,
    });
    return this.mapQuestion(updated);
  }

  private mapQuestion(
    question: Prisma.QuestionGetPayload<{ include: typeof questionInclude }>,
  ) {
    return {
      id: question.id,
      sortOrder: question.sortOrder,
      prompt: question.prompt,
      imageUrl: question.imageUrl,
      explanation: question.explanation,
      correctOptionId: question.correctOptionId,
      options: question.options.map((option) => ({
        id: option.id,
        sortOrder: option.sortOrder,
        text: option.text,
        isCorrect: option.id === question.correctOptionId,
      })),
    };
  }

  private assertOptionsShape(
    options: { sortOrder: number; text: string }[],
  ) {
    if (options.length !== QUIZ_OPTION_COUNT) {
      throw new BadRequestException(
        `Each question must have exactly ${QUIZ_OPTION_COUNT} options`,
      );
    }
    const orders = options.map((o) => o.sortOrder).sort((a, b) => a - b);
    for (let i = 0; i < QUIZ_OPTION_COUNT; i++) {
      if (orders[i] !== i) {
        throw new BadRequestException(
          `Option sortOrder must be 0..${QUIZ_OPTION_COUNT - 1}`,
        );
      }
    }
    for (const option of options) {
      if (!option.text.trim()) {
        throw new BadRequestException('Option text is required');
      }
    }
  }

  private assertEditable(status: QuizStatus) {
    if (status === QuizStatus.ARCHIVED) {
      throw new BadRequestException('Archived quizzes cannot be edited');
    }
  }

  private async requireQuiz(id: string) {
    const quiz = await this.prisma.quiz.findUnique({ where: { id } });
    if (!quiz) throw new NotFoundException('Quiz not found');
    return quiz;
  }

  private async requireQuestion(quizId: string, questionId: string) {
    const question = await this.prisma.question.findFirst({
      where: { id: questionId, quizId },
    });
    if (!question) throw new NotFoundException('Question not found');
    return question;
  }

  private async nextSortOrder(quizId: string) {
    const last = await this.prisma.question.findFirst({
      where: { quizId },
      orderBy: { sortOrder: 'desc' },
      select: { sortOrder: true },
    });
    return (last?.sortOrder ?? 0) + 1;
  }

  private async uniqueSlug(base: string, excludeId?: string) {
    let candidate = base;
    let suffix = 2;
    while (true) {
      const existing = await this.prisma.quiz.findUnique({
        where: { slug: candidate },
        select: { id: true },
      });
      if (!existing || existing.id === excludeId) return candidate;
      candidate = `${base}-${suffix}`;
      suffix += 1;
    }
  }
}
