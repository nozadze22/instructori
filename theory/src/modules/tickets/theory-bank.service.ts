import { Injectable, NotFoundException } from '@nestjs/common';
import {
  LicenseCategory,
  Prisma,
  TicketCategory,
  TicketStatus,
} from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { DEFAULT_LICENSE_CATEGORY } from '../shared/theory.constants';
import { normalizeTheoryImageUrl } from '../shared/theory-image-url';

const DEFAULT_PER_PAGE = 20;
const MAX_PER_PAGE = 50;

type StudyQuestionRow = {
  id: string;
  sourceId: string | null;
  sortOrder: number;
  prompt: string;
  imageUrl: string | null;
  explanation: string | null;
  correctOptionId: string | null;
  ticketNumber: number;
  ticketTitle: string;
  options: { id: string; sortOrder: number; text: string }[];
};

@Injectable()
export class TheoryBankService {
  constructor(private readonly prisma: PrismaService) {}

  private ticketWhere(license: LicenseCategory) {
    return {
      licenseCategory: license,
      category: TicketCategory.THEORY,
      status: TicketStatus.PUBLISHED,
    } satisfies Prisma.TicketWhereInput;
  }

  async summary(license: LicenseCategory = DEFAULT_LICENSE_CATEGORY) {
    const ticketWhere = this.ticketWhere(license);
    const [questionCount, ticketCount] = await Promise.all([
      this.prisma.question.count({
        where: {
          correctOptionId: { not: null },
          ticket: ticketWhere,
        },
      }),
      this.prisma.ticket.count({ where: ticketWhere }),
    ]);
    const perPage = DEFAULT_PER_PAGE;
    const pageCount = Math.max(1, Math.ceil(questionCount / perPage));
    return {
      licenseCategory: license,
      totalQuestions: questionCount,
      ticketCount,
      perPage,
      pageCount,
    };
  }

  async topics(license: LicenseCategory = DEFAULT_LICENSE_CATEGORY) {
    const rows = await this.prisma.ticket.findMany({
      where: this.ticketWhere(license),
      orderBy: { number: 'asc' },
      include: {
        _count: {
          select: {
            questions: {
              where: { correctOptionId: { not: null } },
            },
          },
        },
      },
    });

    return rows.map((ticket) => ({
      ticketNumber: ticket.number,
      title: ticket.title,
      description: ticket.description,
      questionCount: ticket._count.questions,
    }));
  }

  async listQuestions(
    license: LicenseCategory = DEFAULT_LICENSE_CATEGORY,
    opts: {
      page?: number;
      perPage?: number;
      ticketNumber?: number;
      sourceId?: string;
      random?: boolean;
    } = {},
  ) {
    const perPage = Math.min(
      MAX_PER_PAGE,
      Math.max(1, opts.perPage ?? DEFAULT_PER_PAGE),
    );
    const page = Math.max(1, opts.page ?? 1);

    const ticketFilter: Prisma.TicketWhereInput = this.ticketWhere(license);
    if (opts.ticketNumber != null) {
      ticketFilter.number = opts.ticketNumber;
    }

    const where: Prisma.QuestionWhereInput = {
      correctOptionId: { not: null },
      ticket: ticketFilter,
    };

    if (opts.sourceId?.trim()) {
      where.sourceId = { contains: opts.sourceId.trim(), mode: 'insensitive' };
    }

    const total = await this.prisma.question.count({ where });

    let rows: StudyQuestionRow[];

    if (opts.random) {
      const ids = await this.prisma.$queryRaw<{ id: string }[]>`
        SELECT q.id
        FROM "Question" q
        INNER JOIN "Ticket" t ON t.id = q."ticketId"
        WHERE t."licenseCategory" = ${license}::"LicenseCategory"
          AND t.category = ${TicketCategory.THEORY}::"TicketCategory"
          AND t.status = ${TicketStatus.PUBLISHED}::"TicketStatus"
          AND q."correctOptionId" IS NOT NULL
        ORDER BY RANDOM()
        LIMIT ${perPage}
      `;
      if (ids.length === 0) {
        rows = [];
      } else {
        const loaded = await this.prisma.question.findMany({
          where: { id: { in: ids.map((r) => r.id) } },
          include: {
            options: { orderBy: { sortOrder: 'asc' } },
            ticket: { select: { number: true, title: true } },
          },
        });
        const order = new Map(ids.map((r, i) => [r.id, i]));
        loaded.sort(
          (a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0),
        );
        rows = loaded.map((q) => this.toStudyRow(q));
      }

      return {
        licenseCategory: license,
        page: 1,
        perPage,
        total,
        pageCount: Math.max(1, Math.ceil(total / perPage)),
        random: true,
        items: rows,
      };
    }

    const skip = (page - 1) * perPage;
    const questions = await this.prisma.question.findMany({
      where,
      skip,
      take: perPage,
      orderBy: [{ ticket: { number: 'asc' } }, { sortOrder: 'asc' }],
      include: {
        options: { orderBy: { sortOrder: 'asc' } },
        ticket: { select: { number: true, title: true } },
      },
    });

    rows = questions.map((q) => this.toStudyRow(q));

    return {
      licenseCategory: license,
      page,
      perPage,
      total,
      pageCount: Math.max(1, Math.ceil(total / perPage)),
      random: false,
      items: rows,
    };
  }

  async getQuestionBySourceId(
    license: LicenseCategory,
    sourceId: string,
  ) {
    const question = await this.prisma.question.findFirst({
      where: {
        sourceId: { equals: sourceId.trim(), mode: 'insensitive' },
        correctOptionId: { not: null },
        ticket: this.ticketWhere(license),
      },
      include: {
        options: { orderBy: { sortOrder: 'asc' } },
        ticket: { select: { number: true, title: true } },
      },
    });
    if (!question) {
      throw new NotFoundException('Question not found');
    }
    return this.toStudyRow(question);
  }

  private toStudyRow(question: {
    id: string;
    sourceId: string | null;
    sortOrder: number;
    prompt: string;
    imageUrl: string | null;
    explanation: string | null;
    correctOptionId: string | null;
    options: { id: string; sortOrder: number; text: string }[];
    ticket: { number: number; title: string };
  }): StudyQuestionRow {
    return {
      id: question.id,
      sourceId: question.sourceId,
      sortOrder: question.sortOrder,
      prompt: question.prompt,
      imageUrl: normalizeTheoryImageUrl(
        question.imageUrl,
        question.sourceId,
      ),
      explanation: question.explanation,
      correctOptionId: question.correctOptionId,
      ticketNumber: question.ticket.number,
      ticketTitle: question.ticket.title,
      options: question.options.map((o) => ({
        id: o.id,
        sortOrder: o.sortOrder,
        text: o.text,
      })),
    };
  }
}