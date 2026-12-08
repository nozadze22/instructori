import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthUser } from '../auth/dto/auth-types';
import {
  activeEntitlementWhere,
  computeStackedPaymentEntitlementPeriod,
  IndefiniteEntitlementBlocksPaymentError,
  paymentEntitlementReason,
} from './entitlement.util';
import type {
  GrantInstructorEntitlementDto,
  UpdateInstructorEntitlementDto,
} from './dto/platform-services.dto';
import { lockInstructorServicePaymentStack } from './entitlement-stack-lock.util';
import { PlatformServicesService } from './platform-services.service';

export type ResolvedServiceOffer = {
  serviceId: string;
  serviceSlug: string;
  serviceName: string;
  durationDays: number | null;
  catalogPriceGel: number;
  finalPriceGel: number;
  hasAccess: boolean;
  entitlementId: string | null;
  accessSource: 'CATALOG' | 'ENTITLEMENT' | null;
};

const entitlementSelect = {
  id: true,
  instructorId: true,
  serviceId: true,
  isFree: true,
  customPriceGel: true,
  startsAt: true,
  expiresAt: true,
  reason: true,
  revokedAt: true,
  source: true,
  grantedById: true,
  purchasedServiceName: true,
  purchasedServiceSlug: true,
  purchasedDurationDays: true,
  createdAt: true,
  updatedAt: true,
  service: {
    select: {
      id: true,
      slug: true,
      name: true,
      priceGel: true,
      durationDays: true,
      isActive: true,
    },
  },
} satisfies Prisma.InstructorServiceEntitlementSelect;

@Injectable()
export class InstructorEntitlementsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly platformServices: PlatformServicesService,
  ) {}

  async resolveOffer(
    instructorId: string,
    serviceSlug: string,
    at: Date = new Date(),
  ): Promise<ResolvedServiceOffer> {
    const service = await this.platformServices.getBySlug(serviceSlug);
    const entitlement = await this.prisma.instructorServiceEntitlement.findFirst({
      where: {
        instructorId,
        serviceId: service.id,
        ...activeEntitlementWhere(at),
      },
      orderBy: { createdAt: 'desc' },
    });

    if (entitlement) {
      const finalPriceGel = this.finalPriceFromEntitlement(
        service.priceGel,
        entitlement,
      );
      return {
        serviceId: service.id,
        serviceSlug: service.slug,
        serviceName: service.name,
        durationDays: service.durationDays,
        catalogPriceGel: service.priceGel,
        finalPriceGel,
        hasAccess: this.grantsServiceAccess(entitlement),
        entitlementId: entitlement.id,
        accessSource: 'ENTITLEMENT',
      };
    }

    return {
      serviceId: service.id,
      serviceSlug: service.slug,
      serviceName: service.name,
      durationDays: service.durationDays,
      catalogPriceGel: service.priceGel,
      finalPriceGel: service.priceGel,
      hasAccess: false,
      entitlementId: null,
      accessSource: null,
    };
  }

  async hasActiveServiceAccess(
    instructorId: string,
    serviceSlug: string,
    at: Date = new Date(),
  ): Promise<boolean> {
    const offer = await this.resolveOffer(instructorId, serviceSlug, at);
    return offer.hasAccess;
  }

  async listInstructorIdsWithActiveAccess(
    serviceSlug: string,
    at: Date = new Date(),
  ): Promise<string[]> {
    const service = await this.platformServices.getBySlug(serviceSlug);
    const rows = await this.prisma.instructorServiceEntitlement.findMany({
      where: {
        serviceId: service.id,
        ...activeEntitlementWhere(at),
        OR: [{ isFree: true }, { customPriceGel: 0 }, { source: 'PAYMENT' }],
      },
      select: { instructorId: true },
      distinct: ['instructorId'],
    });
    return rows.map((row) => row.instructorId);
  }

  listForInstructor(instructorId: string) {
    return this.prisma.instructorServiceEntitlement.findMany({
      where: { instructorId },
      orderBy: { createdAt: 'desc' },
      select: entitlementSelect,
    });
  }

  listForService(serviceId: string) {
    return this.prisma.instructorServiceEntitlement.findMany({
      where: { serviceId },
      orderBy: { createdAt: 'desc' },
      select: {
        ...entitlementSelect,
        instructor: {
          select: { id: true, fullName: true, email: true },
        },
      },
    });
  }

  async grant(
    admin: AuthUser,
    instructorId: string,
    dto: GrantInstructorEntitlementDto,
  ) {
    await this.assertInstructor(instructorId);
    await this.platformServices.getById(dto.serviceId);

    const isFree = dto.isFree ?? false;
    const customPriceGel =
      dto.customPriceGel === undefined ? null : dto.customPriceGel;

    if (isFree && customPriceGel != null && customPriceGel > 0) {
      throw new BadRequestException(
        'isFree cannot be combined with a positive customPriceGel',
      );
    }

    const startsAt = dto.startsAt ?? new Date();

    return this.prisma.$transaction(async (tx) => {
      await tx.instructorServiceEntitlement.updateMany({
        where: {
          instructorId,
          serviceId: dto.serviceId,
          revokedAt: null,
        },
        data: { revokedAt: new Date() },
      });

      return tx.instructorServiceEntitlement.create({
        data: {
          instructorId,
          serviceId: dto.serviceId,
          isFree,
          customPriceGel: isFree ? null : customPriceGel,
          startsAt,
          expiresAt: dto.expiresAt ?? null,
          reason: dto.reason?.trim() || null,
          grantedById: admin.userId,
          source: 'ADMIN_GRANT',
        },
        select: entitlementSelect,
      });
    });
  }

  async update(id: string, dto: UpdateInstructorEntitlementDto) {
    const existing = await this.prisma.instructorServiceEntitlement.findUnique(
      { where: { id } },
    );
    if (!existing) throw new NotFoundException('Entitlement not found');
    if (existing.revokedAt) {
      throw new BadRequestException('Revoked entitlement cannot be updated');
    }

    const isFree = dto.isFree ?? existing.isFree;
    let customPriceGel =
      dto.customPriceGel === undefined
        ? existing.customPriceGel
        : dto.customPriceGel;

    if (isFree) customPriceGel = null;
    if (isFree && dto.customPriceGel != null && dto.customPriceGel > 0) {
      throw new BadRequestException(
        'isFree cannot be combined with a positive customPriceGel',
      );
    }

    return this.prisma.instructorServiceEntitlement.update({
      where: { id },
      data: {
        isFree,
        customPriceGel,
        startsAt: dto.startsAt,
        expiresAt: dto.expiresAt === undefined ? undefined : dto.expiresAt,
        reason:
          dto.reason === undefined
            ? undefined
            : dto.reason.trim() || null,
      },
      select: entitlementSelect,
    });
  }

  async grantFromPayment(
    input: {
      instructorId: string;
      serviceId: string;
      paymentOrderId: string;
      paidAmountGel: number;
      purchasedDurationDays: number | null;
      purchasedServiceName?: string | null;
      purchasedServiceSlug?: string | null;
    },
    options?: {
      tx?: Prisma.TransactionClient;
      confirmedAt?: Date;
    },
  ) {
    const run = async (tx: Prisma.TransactionClient) => {
      const reason = paymentEntitlementReason(input.paymentOrderId);
      const existingForOrder =
        await tx.instructorServiceEntitlement.findFirst({
          where: { reason },
          select: entitlementSelect,
        });
      if (existingForOrder) {
        return existingForOrder;
      }

      await this.assertInstructor(input.instructorId, tx);

      await lockInstructorServicePaymentStack(
        tx,
        input.instructorId,
        input.serviceId,
      );

      const confirmedAt = options?.confirmedAt ?? new Date();
      const existingRows = await tx.instructorServiceEntitlement.findMany({
        where: {
          instructorId: input.instructorId,
          serviceId: input.serviceId,
        },
        select: {
          startsAt: true,
          expiresAt: true,
          revokedAt: true,
        },
      });

      let window: { startsAt: Date; expiresAt: Date | null };
      try {
        window = computeStackedPaymentEntitlementPeriod({
          confirmedAt,
          durationDays: input.purchasedDurationDays,
          existing: existingRows,
        });
      } catch (error) {
        if (error instanceof IndefiniteEntitlementBlocksPaymentError) {
          throw new BadRequestException(error.message);
        }
        throw error;
      }

      return tx.instructorServiceEntitlement.create({
        data: {
          instructorId: input.instructorId,
          serviceId: input.serviceId,
          isFree: false,
          customPriceGel: input.paidAmountGel,
          startsAt: window.startsAt,
          expiresAt: window.expiresAt,
          reason,
          source: 'PAYMENT',
          purchasedServiceName: input.purchasedServiceName ?? null,
          purchasedServiceSlug: input.purchasedServiceSlug ?? null,
          purchasedDurationDays: input.purchasedDurationDays,
        },
        select: entitlementSelect,
      });
    };

    if (options?.tx) {
      return run(options.tx);
    }
    return this.prisma.$transaction(run);
  }

  async revoke(id: string) {
    const existing = await this.prisma.instructorServiceEntitlement.findUnique(
      { where: { id } },
    );
    if (!existing) throw new NotFoundException('Entitlement not found');
    if (existing.revokedAt) return { ok: true as const };

    await this.prisma.instructorServiceEntitlement.update({
      where: { id },
      data: { revokedAt: new Date() },
    });
    return { ok: true as const };
  }

  private grantsServiceAccess(entitlement: {
    isFree: boolean;
    customPriceGel: number | null;
    source: 'ADMIN_GRANT' | 'PAYMENT';
  }): boolean {
    if (entitlement.isFree || entitlement.customPriceGel === 0) return true;
    if (entitlement.source === 'PAYMENT') return true;
    return false;
  }

  private finalPriceFromEntitlement(
    catalogPriceGel: number,
    entitlement: {
      isFree: boolean;
      customPriceGel: number | null;
    },
  ): number {
    if (entitlement.isFree) return 0;
    if (entitlement.customPriceGel != null) return entitlement.customPriceGel;
    return catalogPriceGel;
  }

  private async assertInstructor(
    instructorId: string,
    tx: Prisma.TransactionClient | PrismaService = this.prisma,
  ) {
    const user = await tx.user.findUnique({
      where: { id: instructorId },
      select: { id: true, role: true },
    });
    if (!user) throw new NotFoundException('User not found');
    if (user.role !== 'INSTRUCTOR') {
      throw new BadRequestException('User is not an instructor');
    }
  }
}