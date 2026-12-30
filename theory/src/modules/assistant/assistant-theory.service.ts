import { BadRequestException, Injectable } from '@nestjs/common';
import {
  ExamAttemptStatus,
  LicenseCategory,
  Prisma,
  TicketCategory,
  TicketStatus,
} from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { parseLicenseCategory } from '../shared/theory-config';
import { TheoryBankService } from '../tickets/theory-bank.service';
import type {
  AssistantTheoryLookupDto,
  AssistantTheoryOverviewDto,
} from './dto/assistant-theory.dto';

const MAX_LOOKUP_MATCHES = 3;
const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'] as const;

export type AssistantTheoryMatch = {
  licenseCategory: LicenseCategory;
  ticketNumber: number;
  ticketTitle: string;
  questionNumber: number;
  sourceId: string | null;
  prompt: string;
  hasImage: boolean;
  options: Array<{ letter: string; text: string }>;
  correctLetter?: string;
  correctText?: string;
  explanation?: string | null;
};

@Injectable()
export class AssistantTheoryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly theoryBank: TheoryBankService,
  ) {}

  async overview(input: AssistantTheoryOverviewDto) {
    const license = parseLicenseCategory(input.license);
    const answersHidden = await this.hasActiveExam(input.userId);
    const [summary, topics] = await Promise.all([
      this.theoryBank.summary(license),
      this.theoryBank.topics(license),
    ]);

    return {
      licenseCategory: license,
      answersHidden,
      totalQuestions: summary.totalQuestions,
      ticketCount: summary.ticketCount,
      topics: topics.map((topic) => ({
        ticketNumber: topic.ticketNumber,
        title: topic.title,
        questionCount: topic.questionCount,
      })),
    };
  }

  async lookup(input: AssistantTheoryLookupDto) {
    const license = parseLicenseCategory(input.license);
    const query = input.query?.trim() ?? '';
    const sourceId = input.sourceId?.trim() ?? '';
    const ticketNumber = input.ticketNumber;
    const questionNumber = input.questionNumber;

    const hasExactTicketQuestion =
      ticketNumber != null && questionNumber != null;
    if (!sourceId && !query && !hasExactTicketQuestion) {
      throw new BadRequestException(
        'Provide sourceId, query, or ticketNumber with questionNumber',
      );
    }

    const answersHidden = await this.hasActiveExam(input.userId);
    if (answersHidden) {
      return {
        licenseCategory: license,
        answersHidden: true,
        matches: [] as AssistantTheoryMatch[],
      };
    }

    const ticketFilter: Prisma.TicketWhereInput = {
      licenseCategory: license,
      category: TicketCategory.THEORY,
      status: TicketStatus.PUBLISHED,
    };
    if (ticketNumber != null) {
      ticketFilter.number = ticketNumber;
    }

    const where: Prisma.QuestionWhereInput = {
      correctOptionId: { not: null },
      ticket: ticketFilter,
    };

    if (sourceId) {
      where.sourceId = { equals: sourceId, mode: 'insensitive' };
    } else if (hasExactTicketQuestion) {
      where.sortOrder = questionNumber;
    } else {
      where.prompt = { contains: query, mode: 'insensitive' };
    }

    const rows = await this.prisma.question.findMany({
      where,
      take: MAX_LOOKUP_MATCHES,
      orderBy: [{ ticket: { number: 'asc' } }, { sortOrder: 'asc' }],
      include: {
        options: { orderBy: { sortOrder: 'asc' } },
        ticket: { select: { number: true, title: true, licenseCategory: true } },
      },
    });

    return {
      licenseCategory: license,
      answersHidden: false,
      matches: rows.map((row) => this.toMatch(row)),
    };
  }

  private async hasActiveExam(userId: string | undefined): Promise<boolean> {
    const owner = userId?.trim();
    if (!owner) {
      return false;
    }

    const attempt = await this.prisma.examAttempt.findFirst({
      where: {
        userId: owner,
        status: ExamAttemptStatus.IN_PROGRESS,
        deadlineAt: { gt: new Date() },
      },
      select: { id: true },
    });
    return attempt != null;
  }

  private toMatch(question: {
    sourceId: string | null;
    sortOrder: number;
    prompt: string;
    imageUrl: string | null;
    explanation: string | null;
    correctOptionId: string | null;
    options: { id: string; sortOrder: number; text: string }[];
    ticket: { number: number; title: string; licenseCategory: LicenseCategory };
  }): AssistantTheoryMatch {
    const options = question.options
      .slice()
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((option, index) => ({
        letter: OPTION_LETTERS[index] ?? String(index + 1),
        text: option.text,
      }));
    const correctIndex = question.options
      .slice()
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .findIndex((option) => option.id === question.correctOptionId);
    const correct = correctIndex >= 0 ? options[correctIndex] : undefined;

    return {
      licenseCategory: question.ticket.licenseCategory,
      ticketNumber: question.ticket.number,
      ticketTitle: question.ticket.title,
      questionNumber: question.sortOrder,
      sourceId: question.sourceId,
      prompt: question.prompt,
      hasImage: Boolean(question.imageUrl),
      options,
      ...(correct
        ? { correctLetter: correct.letter, correctText: correct.text }
        : {}),
      explanation: question.explanation,
    };
  }
}
