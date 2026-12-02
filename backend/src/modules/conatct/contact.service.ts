import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import type { Contact } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { EmailClientService } from '../email-client/email-client.service';
import { CreateContactDto } from './dto/contact.dto';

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

  getAllContact(): Promise<Contact[]> {
    return this.prisma.contact.findMany({
      select: {
        id: true,
        fullName: true,
        email: true,
        subject: true,
        message: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }
}
