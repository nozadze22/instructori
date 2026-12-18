import { ConfigService } from '@nestjs/config';
import { LicenseCategory, TicketCategory, TicketStatus } from '@prisma/client';
import type { PrismaService } from '../../prisma/prisma.service';
import {
  LICENSE_CATEGORY_VALUES,
  LICENSE_EXAM_RULES,
} from './theory.constants';
import { readExamConfig, type ExamRuntimeConfig } from './theory-config';

export type PublicLicenseCategoryDto = {
  id: LicenseCategory;
  label: string;
  shortLabel: string;
  /** UI-ში არჩევადი (B + მოტო ჯგუფი A; AM picker-ში A-სთან ერთად). */
  enabled: boolean;
  /** საკმარისი კითხვა გამოცდის დასაწყებად. */
  examReady: boolean;
  questionCount: number;
  ticketCount: number;
  exam: ExamRuntimeConfig;
};

export async function listPublicLicenseCategories(
  prisma: PrismaService,
  config: ConfigService,
): Promise<PublicLicenseCategoryDto[]> {
  const result: PublicLicenseCategoryDto[] = [];

  for (const id of LICENSE_CATEGORY_VALUES) {
    const rules = LICENSE_EXAM_RULES[id];
    const exam = readExamConfig(config, id);

    const [ticketCount, questionCount] = await Promise.all([
      prisma.ticket.count({
        where: {
          licenseCategory: id,
          category: TicketCategory.THEORY,
          status: TicketStatus.PUBLISHED,
        },
      }),
      prisma.question.count({
        where: {
          correctOptionId: { not: null },
          ticket: {
            licenseCategory: id,
            category: TicketCategory.THEORY,
            status: TicketStatus.PUBLISHED,
          },
        },
      }),
    ]);

    result.push({
      id,
      label: rules.label,
      shortLabel: rules.shortLabel,
      enabled: rules.enabledByDefault,
      examReady: questionCount >= exam.questionCount,
      questionCount,
      ticketCount,
      exam,
    });
  }

  return result;
}
