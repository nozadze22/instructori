import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  LicenseCategory,
  Prisma,
  TicketCategory,
  TicketStatus,
} from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { S3StorageService } from '../../storage/s3-storage.service';
import type { UploadedImageFile } from '../../storage/uploaded-image.type';
import {
  DEFAULT_LICENSE_CATEGORY,
  QUESTION_OPTION_COUNT,
} from '../shared/theory.constants';
import { toAdminTicketDetail } from '../shared/theory-mappers';
import { assertTicketPublishable } from '../shared/theory-validation';
import type {
  CreateQuestionDto,
  CreateTicketDto,
  UpdateQuestionDto,
  UpdateTicketDto,
} from './dto/admin-ticket.dto';

const questionInclude = {
  options: { orderBy: { sortOrder: 'asc' as const } },
} satisfies Prisma.QuestionInclude;

const ticketDetailInclude = {
  questions: {
    orderBy: { sortOrder: 'asc' as const },
    include: questionInclude,
  },
} satisfies Prisma.TicketInclude;

@Injectable()
export class AdminTicketsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: S3StorageService,
  ) {}

  list(filters?: {
    licenseCategory?: LicenseCategory;
    category?: TicketCategory;
  }) {
    return this.prisma.ticket.findMany({
      where: {
        ...(filters?.licenseCategory
          ? { licenseCategory: filters.licenseCategory }
          : {}),
        ...(filters?.category ? { category: filters.category } : {}),
      },
      orderBy: [
        { licenseCategory: 'asc' },
        { category: 'asc' },
        { number: 'asc' },
      ],
      include: {
        _count: { select: { questions: true } },
      },
    });
  }

  async getById(id: string) {
    const ticket = await this.prisma.ticket.findUnique({
      where: { id },
      include: ticketDetailInclude,
    });
    if (!ticket) throw new NotFoundException('Ticket not found');
    return toAdminTicketDetail(ticket);
  }

  async create(dto: CreateTicketDto) {
    const licenseCategory = dto.licenseCategory ?? DEFAULT_LICENSE_CATEGORY;
    const category = dto.category ?? TicketCategory.THEORY;
    await this.assertUniqueNumber(dto.number, licenseCategory, category);
    const ticket = await this.prisma.ticket.create({
      data: {
        number: dto.number,
        title: dto.title.trim(),
        description: dto.description?.trim() || null,
        licenseCategory,
        category,
        status: TicketStatus.DRAFT,
      },
      include: ticketDetailInclude,
    });
    return toAdminTicketDetail(ticket);
  }

  async update(id: string, dto: UpdateTicketDto) {
    const ticket = await this.requireTicket(id);
    if (ticket.status === TicketStatus.ARCHIVED) {
      throw new BadRequestException('Archived tickets cannot be edited');
    }

    const nextNumber = dto.number ?? ticket.number;
    const nextLicense = dto.licenseCategory ?? ticket.licenseCategory;
    const nextCategory = dto.category ?? ticket.category;

    if (
      nextNumber !== ticket.number ||
      nextLicense !== ticket.licenseCategory ||
      nextCategory !== ticket.category
    ) {
      await this.assertUniqueNumber(
        nextNumber,
        nextLicense,
        nextCategory,
        id,
      );
    }

    const updated = await this.prisma.ticket.update({
      where: { id },
      data: {
        number: dto.number,
        title: dto.title?.trim(),
        description:
          dto.description === undefined
            ? undefined
            : dto.description?.trim() || null,
        licenseCategory: dto.licenseCategory,
        category: dto.category,
      },
      include: ticketDetailInclude,
    });
    return toAdminTicketDetail(updated);
  }

  async publish(id: string) {
    const ticket = await this.prisma.ticket.findUnique({
      where: { id },
      include: ticketDetailInclude,
    });
    if (!ticket) throw new NotFoundException('Ticket not found');
    if (ticket.status === TicketStatus.ARCHIVED) {
      throw new BadRequestException('Archived tickets cannot be published');
    }

    assertTicketPublishable(
      ticket.questions.map((q) => ({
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

    const updated = await this.prisma.ticket.update({
      where: { id },
      data: {
        status: TicketStatus.PUBLISHED,
        publishedAt: ticket.publishedAt ?? new Date(),
      },
      include: ticketDetailInclude,
    });
    return toAdminTicketDetail(updated);
  }

  async archive(id: string) {
    await this.requireTicket(id);
    const updated = await this.prisma.ticket.update({
      where: { id },
      data: { status: TicketStatus.ARCHIVED },
      include: ticketDetailInclude,
    });
    return toAdminTicketDetail(updated);
  }

  async remove(id: string) {
    await this.requireTicket(id);

    await this.prisma.$transaction(async (tx) => {
      await tx.examAnswer.deleteMany({
        where: { question: { ticketId: id } },
      });
      await tx.question.updateMany({
        where: { ticketId: id },
        data: { correctOptionId: null },
      });
      await tx.ticket.delete({ where: { id } });
    });

    return { ok: true };
  }

  async addQuestion(ticketId: string, dto: CreateQuestionDto) {
    const ticket = await this.requireTicket(ticketId);
    this.assertEditable(ticket.status);

    this.assertOptionsShape(dto.options);

    const sortOrder = dto.sortOrder ?? (await this.nextSortOrder(ticketId));

    if (sortOrder < 1) {
      throw new BadRequestException('Invalid sortOrder');
    }

    const existing = await this.prisma.question.findUnique({
      where: { ticketId_sortOrder: { ticketId, sortOrder } },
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
          ticketId,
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
    ticketId: string,
    questionId: string,
    dto: UpdateQuestionDto,
  ) {
    const ticket = await this.requireTicket(ticketId);
    this.assertEditable(ticket.status);
    const question = await this.requireQuestion(ticketId, questionId);

    if (dto.options) {
      this.assertOptionsShape(dto.options);
    }

    if (dto.sortOrder != null && dto.sortOrder !== question.sortOrder) {
      const clash = await this.prisma.question.findUnique({
        where: {
          ticketId_sortOrder: { ticketId, sortOrder: dto.sortOrder },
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
        const first =
          next.options.find((o) => o.sortOrder === 0) ?? next.options[0];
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

  async deleteQuestion(ticketId: string, questionId: string) {
    const ticket = await this.requireTicket(ticketId);
    this.assertEditable(ticket.status);
    await this.requireQuestion(ticketId, questionId);

    const used = await this.prisma.examAnswer.count({
      where: { questionId },
    });
    if (used > 0) {
      throw new BadRequestException(
        'Cannot delete a question that appears in existing exam attempts',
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
    ticketId: string,
    questionId: string,
    optionId: string,
  ) {
    const ticket = await this.requireTicket(ticketId);
    this.assertEditable(ticket.status);
    await this.requireQuestion(ticketId, questionId);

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
    ticketId: string,
    questionId: string,
    file: UploadedImageFile,
  ) {
    const ticket = await this.requireTicket(ticketId);
    this.assertEditable(ticket.status);
    await this.requireQuestion(ticketId, questionId);

    const imageUrl = await this.storage.uploadTicketQuestionImage(
      ticketId,
      file,
    );
    const updated = await this.prisma.question.update({
      where: { id: questionId },
      data: { imageUrl },
      include: questionInclude,
    });
    return this.mapQuestion(updated);
  }

  async removeQuestionImage(ticketId: string, questionId: string) {
    const ticket = await this.requireTicket(ticketId);
    this.assertEditable(ticket.status);
    await this.requireQuestion(ticketId, questionId);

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

  private assertOptionsShape(options: { sortOrder: number; text: string }[]) {
    if (options.length !== QUESTION_OPTION_COUNT) {
      throw new BadRequestException(
        `Each question must have exactly ${QUESTION_OPTION_COUNT} options`,
      );
    }
    const orders = options.map((o) => o.sortOrder).sort((a, b) => a - b);
    for (let i = 0; i < QUESTION_OPTION_COUNT; i++) {
      if (orders[i] !== i) {
        throw new BadRequestException(
          `Option sortOrder must be 0..${QUESTION_OPTION_COUNT - 1}`,
        );
      }
    }
    for (const option of options) {
      if (!option.text.trim()) {
        throw new BadRequestException('Option text is required');
      }
    }
  }

  private assertEditable(status: TicketStatus) {
    if (status === TicketStatus.ARCHIVED) {
      throw new BadRequestException('Archived tickets cannot be edited');
    }
  }

  private async requireTicket(id: string) {
    const ticket = await this.prisma.ticket.findUnique({ where: { id } });
    if (!ticket) throw new NotFoundException('Ticket not found');
    return ticket;
  }

  private async requireQuestion(ticketId: string, questionId: string) {
    const question = await this.prisma.question.findFirst({
      where: { id: questionId, ticketId },
    });
    if (!question) throw new NotFoundException('Question not found');
    return question;
  }

  private async nextSortOrder(ticketId: string) {
    const last = await this.prisma.question.findFirst({
      where: { ticketId },
      orderBy: { sortOrder: 'desc' },
      select: { sortOrder: true },
    });
    return (last?.sortOrder ?? 0) + 1;
  }

  private async assertUniqueNumber(
    number: number,
    licenseCategory: LicenseCategory,
    category: TicketCategory,
    excludeId?: string,
  ) {
    const existing = await this.prisma.ticket.findFirst({
      where: { number, licenseCategory, category },
      select: { id: true },
    });
    if (existing && existing.id !== excludeId) {
      throw new BadRequestException(
        `Ticket number ${number} is already used for ${licenseCategory}/${category}`,
      );
    }
  }
}