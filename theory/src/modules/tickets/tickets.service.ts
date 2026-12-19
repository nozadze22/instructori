import { Injectable, NotFoundException } from '@nestjs/common';
import {
  LicenseCategory,
  Prisma,
  TicketCategory,
  TicketStatus,
} from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { DEFAULT_LICENSE_CATEGORY } from '../shared/theory.constants';
import {
  toTicketListItem,
  toTicketStudyDetail,
} from '../shared/theory-mappers';

@Injectable()
export class TicketsService {
  constructor(private readonly prisma: PrismaService) {}

  private ticketSearchFilter(query?: string): Prisma.TicketWhereInput | null {
    const trimmed = query?.trim() ?? '';
    if (!trimmed) return null;

    const text = { contains: trimmed, mode: 'insensitive' as const };
    const or: Prisma.TicketWhereInput[] = [
      { title: text },
      { description: text },
      {
        questions: {
          some: {
            OR: [
              { prompt: text },
              { explanation: text },
              { options: { some: { text } } },
            ],
          },
        },
      },
    ];
    const asNumber = Number(trimmed);
    if (Number.isInteger(asNumber) && asNumber > 0) {
      or.push({ number: asNumber });
    }

    return { OR: or };
  }

  private publishedListWhere(
    category: TicketCategory,
    licenseCategory: LicenseCategory,
    search?: string,
  ): Prisma.TicketWhereInput {
    const base = this.publishedWhere(category, licenseCategory);
    const searchClause = this.ticketSearchFilter(search);
    return searchClause ? { AND: [base, searchClause] } : base;
  }

  private publishedWhere(
    category: TicketCategory,
    licenseCategory: LicenseCategory,
  ) {
    return category === TicketCategory.PRACTICE_QUIZ
      ? { status: TicketStatus.PUBLISHED, category }
      : {
          status: TicketStatus.PUBLISHED,
          category,
          licenseCategory,
        };
  }

  listPublished(
    category: TicketCategory = TicketCategory.THEORY,
    licenseCategory: LicenseCategory = DEFAULT_LICENSE_CATEGORY,
  ) {
    const where = this.publishedWhere(category, licenseCategory);

    return this.prisma.ticket
      .findMany({
        where,
        orderBy: { number: 'asc' },
        include: { _count: { select: { questions: true } } },
      })
      .then((rows) =>
        rows.map((row) =>
          toTicketListItem({
            ...row,
            licenseCategory: row.licenseCategory,
          }),
        ),
      );
  }

  async listPublishedPage(
    category: TicketCategory = TicketCategory.THEORY,
    licenseCategory: LicenseCategory = DEFAULT_LICENSE_CATEGORY,
    page = 1,
    perPage = 10,
    search?: string,
  ) {
    const where = this.publishedListWhere(category, licenseCategory, search);
    const safePerPage = Math.min(50, Math.max(1, Math.floor(perPage)));
    const safePage = Math.max(1, Math.floor(page));
    const skip = (safePage - 1) * safePerPage;

    const [total, rows] = await this.prisma.$transaction([
      this.prisma.ticket.count({ where }),
      this.prisma.ticket.findMany({
        where,
        orderBy: { number: 'asc' },
        skip,
        take: safePerPage,
        include: { _count: { select: { questions: true } } },
      }),
    ]);

    const pageCount = Math.max(1, Math.ceil(total / safePerPage));

    return {
      licenseCategory:
        category === TicketCategory.THEORY ? licenseCategory : null,
      page: safePage,
      perPage: safePerPage,
      total,
      pageCount,
      items: rows.map((row) =>
        toTicketListItem({
          ...row,
          licenseCategory: row.licenseCategory,
        }),
      ),
    };
  }

  async getPublishedByNumber(
    number: number,
    category: TicketCategory = TicketCategory.THEORY,
    licenseCategory: LicenseCategory = DEFAULT_LICENSE_CATEGORY,
  ) {
    const where =
      category === TicketCategory.PRACTICE_QUIZ
        ? { number, status: TicketStatus.PUBLISHED, category }
        : {
            number,
            status: TicketStatus.PUBLISHED,
            category,
            licenseCategory,
          };

    const ticket = await this.prisma.ticket.findFirst({
      where,
      include: {
        questions: {
          orderBy: { sortOrder: 'asc' },
          include: { options: { orderBy: { sortOrder: 'asc' } } },
        },
      },
    });

    if (!ticket) {
      throw new NotFoundException('Ticket not found');
    }

    return toTicketStudyDetail(ticket);
  }
}
