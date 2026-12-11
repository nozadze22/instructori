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
  entitlementGrantsPackageAccess,
  IndefiniteEntitlementBlocksPaymentError,
  MS_PER_DAY,
  paymentEntitlementReason,
} from './entitlement.util';
import type {
  GrantInstructorEntitlementDto,
  UpdateInstructorEntitlementDto,
} from './dto/platform-services.dto';
import { lockInstructorServicePaymentStack } from './entitlement-stack-lock.util';
import { resolveCatalogPricing } from './platform-service-pricing.util';
import { PlatformServicesService } from './platform-services.service';

export type ResolvedServiceOffer = {
  serviceId: string;
  serviceSlug: string;
  serviceName: string;
  description: string | null;
  durationDays: number | null;
  catalogPriceGel: number;
  finalPriceGel: number;
  hasAccess: boolean;
  entitlementId: string | null;
  accessSource: 'CATALOG' | 'ENTITLEMENT' | null;
  /** Active admin free package — purchase is blocked platform-wide. */
  onFreePackage: boolean;
  purchaseBlockedReason: 'FREE_PACKAGE' | null;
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
    const pricing = resolveCatalogPricing(service);
    const onFreePackage = await this.hasActiveFreePackageAccess(
      instructorId,
      at,
    );
    const purchaseBlockedReason = onFreePackage
      ? ('FREE_PACKAGE' as const)
      : null;
    const entitlement = await this.prisma.instructorServiceEntitlement.findFirst({
      where: {
        instructorId,
        serviceId: service.id,
        ...activeEntitlementWhere(at),
      },
      orderBy: { createdAt: 'desc' },
    });

    if (entitlement) {
      const finalPriceGel = onFreePackage
        ? 0
        : this.finalPriceFromEntitlement(pricing.finalPriceGel, entitlement);
      return {
        serviceId: service.id,
        serviceSlug: service.slug,
        serviceName: service.name,
        description: service.description ?? null,
        durationDays: service.durationDays,
        catalogPriceGel: pricing.catalogPriceGel,
        finalPriceGel,
        hasAccess: this.grantsServiceAccess(entitlement),
        entitlementId: entitlement.id,
        accessSource: 'ENTITLEMENT',
        onFreePackage,
        purchaseBlockedReason,
      };
    }

    return {
      serviceId: service.id,
      serviceSlug: service.slug,
      serviceName: service.name,
      description: service.description ?? null,
      durationDays: service.durationDays,
      catalogPriceGel: pricing.catalogPriceGel,
      finalPriceGel: onFreePackage ? 0 : pricing.finalPriceGel,
      hasAccess: false,
      entitlementId: null,
      accessSource: null,
      onFreePackage,
      purchaseBlockedReason,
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

  /** Any non-expired entitlement that unlocks paid platform features. */
  async hasActivePackageAccess(
    instructorId: string,
    at: Date = new Date(),
  ): Promise<boolean> {
    const rows = await this.prisma.instructorServiceEntitlement.findMany({
      where: {
        instructorId,
        ...activeEntitlementWhere(at),
      },
      select: {
        isFree: true,
        customPriceGel: true,
        source: true,
      },
    });
    return rows.some((row) => entitlementGrantsPackageAccess(row));
  }

  /** Active free admin grant (or zero-price grant) — blocks paid checkout. */
  async hasActiveFreePackageAccess(
    instructorId: string,
    at: Date = new Date(),
  ): Promise<boolean> {
    const row = await this.prisma.instructorServiceEntitlement.findFirst({
      where: {
        instructorId,
        ...activeEntitlementWhere(at),
        OR: [{ isFree: true }, { customPriceGel: 0 }],
      },
      select: { id: true },
    });
    return row != null;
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

  async listMine(instructorId: string) {
    const now = new Date();
    const rows = await this.prisma.instructorServiceEntitlement.findMany({
      where: { instructorId, revokedAt: null },
      orderBy: [{ startsAt: 'desc' }],
      select: entitlementSelect,
    });

    return {
      items: rows.map((row) => {
        const serviceName =
          row.purchasedServiceName?.trim() || row.service.name;
        const durationDays =
          row.purchasedDurationDays ?? row.service.durationDays;
        let status: 'ACTIVE' | 'SCHEDULED' | 'EXPIRED';
        if (row.startsAt.getTime() > now.getTime()) {
          status = 'SCHEDULED';
        } else if (row.expiresAt && row.expiresAt.getTime() <= now.getTime()) {
          status = 'EXPIRED';
        } else {
          status = 'ACTIVE';
        }

        const daysRemaining =
          row.expiresAt == null
            ? null
            : Math.max(
                0,
                Math.ceil(
                  (row.expiresAt.getTime() - now.getTime()) / MS_PER_DAY,
                ),
              );

        return {
          id: row.id,
          serviceName,
          serviceSlug: row.purchasedServiceSlug ?? row.service.slug,
          durationDays,
          startsAt: row.startsAt.toISOString(),
          expiresAt: row.expiresAt?.toISOString() ?? null,
          daysRemaining,
          unlimited: row.expiresAt == null,
          status,
          source: row.source,
          isFree: row.isFree || row.customPriceGel === 0,
        };
      }),
    };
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
    const expiresAt = this.resolveGrantExpiresAt(startsAt, dto);

    return this.prisma.$transaction(async (tx) => {
      await tx.instructorServiceEntitlement.updateMany({
        where: {
          instructorId,
          serviceId: dto.serviceId,
          revokedAt: null,
        },
        data: { revokedAt: new Date() },
      });

      const created = await tx.instructorServiceEntitlement.create({
        data: {
          instructorId,
          serviceId: dto.serviceId,
          isFree,
          customPriceGel: isFree ? null : customPriceGel,
          startsAt,
          expiresAt,
          reason: dto.reason?.trim() || null,
          grantedById: admin.userId,
          source: 'ADMIN_GRANT',
        },
        select: entitlementSelect,
      });

      // Free package unlock: activate pending instructors in one step
      if (isFree) {
        await tx.user.updateMany({
          where: {
            id: instructorId,
            role: 'INSTRUCTOR',
            accessStatus: 'PENDING',
          },
          data: {
            accessStatus: 'ACTIVE',
            accessSource: 'ADMIN',
            accessGrantedAt: new Date(),
          },
        });
      }

      return created;
    });
  }

  private resolveGrantExpiresAt(
    startsAt: Date,
    dto: Pick<GrantInstructorEntitlementDto, 'expiresAt' | 'durationDays'>,
  ): Date | null {
    if (dto.expiresAt !== undefined && dto.expiresAt !== null) {
      if (
        dto.durationDays != null &&
        dto.durationDays > 0
      ) {
        throw new BadRequestException(
          'Provide either expiresAt or durationDays, not both',
        );
      }
      return dto.expiresAt;
    }
    if (dto.expiresAt === null) {
      return null;
    }
    if (dto.durationDays != null && dto.durationDays > 0) {
      return new Date(startsAt.getTime() + dto.durationDays * MS_PER_DAY);
    }
    return null;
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
    return entitlementGrantsPackageAccess(entitlement);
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