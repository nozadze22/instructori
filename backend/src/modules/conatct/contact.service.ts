import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import type { Contact, Prisma } from '@prisma/client';
import {
  contactChannelFromSubject,
  INSTRUCTOR_SUPPORT_SUBJECT_PREFIX,
  type ContactChannel,
} from './contact-channel';
import { PrismaService } from '../../prisma/prisma.service';
import { EmailClientService } from '../email-client/email-client.service';
import { CreateContactDto } from './dto/contact.dto';
import type { CreateInstructorSupportDto } from './dto/instructor-support.dto';
import { instructorSupportSubject } from './instructor-support-labels';

const DAILY_CONTACT_LIMIT = 3;

function startOfUtcDay(): Date {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
}

@Injectable()
export class ContactService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailClient: EmailClientService,
  ) {}

  private async assertDailyContactLimit(email: string) {
    const since = startOfUtcDay();
    const normalizedEmail = email.trim().toLowerCase();
    const count = await this.prisma.contact.count({
      where: {
        email: { equals: normalizedEmail, mode: 'insensitive' },
        createdAt: { gte: since },
      },
    });
    if (count >= DAILY_CONTACT_LIMIT) {
      throw new HttpException(
        'contact daily limit exceeded',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  async create(dto: CreateContactDto): Promise<Contact> {
    await this.assertDailyContactLimit(dto.email);

    const contact = await this.prisma.contact.create({
      data: {
        fullName: dto.fullName,
        email: dto.email,
        subject: dto.subject,
        message: dto.message,
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        subject: true,
        message: true,
        createdAt: true,
      },
    });

    void this.emailClient.sendContactAdmin({
      fullName: contact.fullName,
      email: contact.email,
      subject: contact.subject,
      message: contact.message,
    });

    return contact;
  }

  async createInstructorSupport(
    userId: string,
    dto: CreateInstructorSupportDto,
  ): Promise<Contact> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        profile: { select: { phone: true } },
      },
    });
    if (!user) {
      throw new HttpException('user not found', HttpStatus.NOT_FOUND);
    }

    await this.assertDailyContactLimit(user.email);

    const phone = user.profile?.phone?.trim() || '—';
    const subject = instructorSupportSubject(dto.category);
    const ref = dto.paymentReference?.trim();
    const message = [
      '[ინსტრუქტორის მხარდაჭერა]',
      `მომხმარებლის ID: ${user.id}`,
      `ტელეფონი (პროფილი): ${phone}`,
      ...(ref ? [`ინვოისი / შეკვეთა: ${ref}`] : []),
      '',
      dto.message.trim(),
    ].join('\n');

    const contact = await this.prisma.contact.create({
      data: {
        fullName: user.fullName,
        email: user.email,
        subject,
        message,
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        subject: true,
        message: true,
        createdAt: true,
      },
    });

    void this.emailClient.sendContactAdmin({
      fullName: contact.fullName,
      email: contact.email,
      subject: contact.subject,
      message: contact.message,
    });

    return contact;
  }

  async listForAdmin(options?: {
    channel?: 'all' | 'support' | 'public';
    limit?: number;
  }): Promise<{
    items: Array<{
      id: string;
      fullName: string;
      email: string;
      subject: string;
      message: string;
      createdAt: string;
      channel: ContactChannel;
    }>;
    supportUnreadHint: number;
  }> {
    const channel = options?.channel ?? 'all';
    const take = Math.min(Math.max(options?.limit ?? 250, 1), 500);

    const where: Prisma.ContactWhereInput = {};
    if (channel === 'support') {
      where.subject = { startsWith: INSTRUCTOR_SUPPORT_SUBJECT_PREFIX };
    } else if (channel === 'public') {
      where.NOT = { subject: { startsWith: INSTRUCTOR_SUPPORT_SUBJECT_PREFIX } };
    }

    const rows = await this.prisma.contact.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take,
      select: {
        id: true,
        fullName: true,
        email: true,
        subject: true,
        message: true,
        createdAt: true,
      },
    });

    const supportCount = await this.prisma.contact.count({
      where: { subject: { startsWith: INSTRUCTOR_SUPPORT_SUBJECT_PREFIX } },
    });

    return {
      items: rows.map((row) => ({
        ...row,
        createdAt: row.createdAt.toISOString(),
        channel: contactChannelFromSubject(row.subject),
      })),
      supportUnreadHint: supportCount,
    };
  }
}
