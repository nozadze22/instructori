import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BankDemoSessionStatus } from '@prisma/client';
import { randomUUID } from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthUser } from '../auth/dto/auth-types';
import { mockCheckoutTokensEqual } from '../payments/payment-order-client.util';
import { PlatformServicesService } from '../platform-services/platform-services.service';
import type {
  CompleteBankDemoSessionDto,
  CreateBankDemoSessionDto,
} from './dto/bank-demo.dto';

const SESSION_TTL_MS = 15 * 60 * 1000;
const MAX_SESSIONS_PER_HOUR = 20;

@Injectable()
export class BankDemoService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly catalog: PlatformServicesService,
  ) {}

  async getEligibility(user: AuthUser) {
    if (user.role !== 'INSTRUCTOR') {
      return { eligible: false as const, bankDemoAccessEnabled: false };
    }

    const row = await this.prisma.user.findUnique({
      where: { id: user.userId },
      select: { bankDemoAccessEnabled: true },
    });

    return {
      eligible: Boolean(row?.bankDemoAccessEnabled),
      bankDemoAccessEnabled: Boolean(row?.bankDemoAccessEnabled),
    };
  }

  private async assertDemoAccess(user: AuthUser) {
    if (user.role !== 'INSTRUCTOR') {
      throw new ForbiddenException('Bank demo is only for instructor accounts');
    }

    const row = await this.prisma.user.findUnique({
      where: { id: user.userId },
      select: { bankDemoAccessEnabled: true },
    });

    if (!row?.bankDemoAccessEnabled) {
      throw new ForbiddenException('Bank demo access is not enabled for this account');
    }
  }

  async createSession(user: AuthUser, dto: CreateBankDemoSessionDto) {
    await this.assertDemoAccess(user);

    const since = new Date(Date.now() - 60 * 60 * 1000);
    const recentCount = await this.prisma.bankDemoCheckoutSession.count({
      where: {
        instructorId: user.userId,
        createdAt: { gte: since },
      },
    });
    if (recentCount >= MAX_SESSIONS_PER_HOUR) {
      throw new HttpException(
        'Too many demo sessions. Please try again later.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const service = await this.catalog.getBySlug(dto.serviceSlug);
    if (!service.isActive) {
      throw new BadRequestException('Package is not available');
    }

    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
    const completionSecret = randomUUID();

    const session = await this.prisma.$transaction(async (tx) => {
      await tx.bankDemoCheckoutSession.updateMany({
        where: {
          instructorId: user.userId,
          status: BankDemoSessionStatus.OPEN,
        },
        data: {
          status: BankDemoSessionStatus.EXPIRED,
        },
      });

      return tx.bankDemoCheckoutSession.create({
        data: {
          instructorId: user.userId,
          serviceId: service.id,
          serviceName: service.name,
          serviceSlug: service.slug,
          priceGel: service.priceGel,
          durationDays: service.durationDays,
          completionSecret,
          expiresAt,
        },
      });
    });

    return {
      session: this.toClientView(session),
      completionToken: completionSecret,
      checkoutPath: `/bank-demo/checkout/${session.id}`,
      paymentPath: `/bank-demo/pay/${session.id}`,
    };
  }

  async getPaymentSession(sessionId: string, user: AuthUser) {
    await this.assertDemoAccess(user);
    const session = await this.loadOwnedSession(sessionId, user.userId);
    const current = this.withExpiryApplied(session);

    if (current.status !== BankDemoSessionStatus.OPEN) {
      throw new BadRequestException('Demo payment is no longer available');
    }
    if (current.expiresAt.getTime() <= Date.now()) {
      throw new BadRequestException('Demo session expired');
    }

    return {
      session: this.toClientView(current),
      completionToken: current.completionSecret,
    };
  }

  async getSession(sessionId: string, user: AuthUser) {
    await this.assertDemoAccess(user);
    const session = await this.loadOwnedSession(sessionId, user.userId);
    return { session: this.toClientView(this.withExpiryApplied(session)) };
  }

  async completeSession(
    sessionId: string,
    user: AuthUser,
    dto: CompleteBankDemoSessionDto,
  ) {
    await this.assertDemoAccess(user);

    const session = await this.loadOwnedSession(sessionId, user.userId);
    const current = this.withExpiryApplied(session);

    if (current.status !== BankDemoSessionStatus.OPEN) {
      return {
        ok: true as const,
        status: current.status,
        resultPath:
          current.status === BankDemoSessionStatus.DEMO_SUCCESS
            ? `/bank-demo/result/success?sessionId=${session.id}`
            : `/bank-demo/result/failure?sessionId=${session.id}`,
      };
    }

    if (current.expiresAt.getTime() <= Date.now()) {
      throw new BadRequestException('Demo session expired');
    }

    if (
      !mockCheckoutTokensEqual(current.completionSecret, dto.completionToken)
    ) {
      throw new ForbiddenException('Invalid completion token');
    }

    const nextStatus =
      dto.outcome === 'success'
        ? BankDemoSessionStatus.DEMO_SUCCESS
        : BankDemoSessionStatus.DEMO_FAILURE;

    const updated = await this.prisma.bankDemoCheckoutSession.update({
      where: { id: sessionId },
      data: {
        status: nextStatus,
        completedAt: new Date(),
      },
    });

    return {
      ok: true as const,
      status: updated.status,
      resultPath:
        dto.outcome === 'success'
          ? `/bank-demo/result/success?sessionId=${session.id}`
          : `/bank-demo/result/failure?sessionId=${session.id}`,
    };
  }

  async setBankDemoAccess(
    adminUserId: string,
    instructorId: string,
    enabled: boolean,
  ) {
    const instructor = await this.prisma.user.findFirst({
      where: { id: instructorId, role: 'INSTRUCTOR' },
      select: { id: true },
    });
    if (!instructor) {
      throw new NotFoundException('Instructor not found');
    }

    const user = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: instructorId },
        data: { bankDemoAccessEnabled: enabled },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          accessStatus: true,
          accessSource: true,
          accessGrantedAt: true,
          createdAt: true,
          bankDemoAccessEnabled: true,
        },
      });

      await tx.bankDemoAccessAuditLog.create({
        data: {
          adminUserId,
          instructorId,
          enabled,
        },
      });

      if (!enabled) {
        await tx.bankDemoCheckoutSession.updateMany({
          where: {
            instructorId,
            status: BankDemoSessionStatus.OPEN,
          },
          data: { status: BankDemoSessionStatus.EXPIRED },
        });
      }

      return updated;
    });

    return { user };
  }

  private async loadOwnedSession(sessionId: string, instructorId: string) {
    const session = await this.prisma.bankDemoCheckoutSession.findUnique({
      where: { id: sessionId },
    });
    if (!session || session.instructorId !== instructorId) {
      throw new NotFoundException('Demo session not found');
    }
    return session;
  }

  private withExpiryApplied<T extends { status: BankDemoSessionStatus; expiresAt: Date }>(
    session: T,
  ): T {
    if (
      session.status === BankDemoSessionStatus.OPEN &&
      session.expiresAt.getTime() <= Date.now()
    ) {
      return { ...session, status: BankDemoSessionStatus.EXPIRED };
    }
    return session;
  }

  private toClientView(session: {
    id: string;
    serviceName: string;
    serviceSlug: string;
    priceGel: number;
    durationDays: number | null;
    status: BankDemoSessionStatus;
    expiresAt: Date;
    completedAt: Date | null;
    createdAt: Date;
  }) {
    return {
      id: session.id,
      serviceName: session.serviceName,
      serviceSlug: session.serviceSlug,
      priceGel: session.priceGel,
      durationDays: session.durationDays,
      status: session.status,
      expiresAt: session.expiresAt.toISOString(),
      completedAt: session.completedAt?.toISOString() ?? null,
      createdAt: session.createdAt.toISOString(),
      isDemo: true as const,
      orderReference: `DEMO-${session.id.slice(0, 8).toUpperCase()}`,
    };
  }
}