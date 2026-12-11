import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  forwardRef,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  InstructorSubscriptionStatus,
  PaymentOrderKind,
  PaymentOrderStatus,
  PaymentProvider,
  type Prisma,
} from '@prisma/client';
import { randomUUID } from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthUser } from '../auth/dto/auth-types';
import { resolvePublicAppUrl } from '../../lib/public-app-url';
import { BogPaymentsClient } from './bog/bog-payments.client';
import { PaymentProviderConfig } from './payment-provider.config';
import { PaymentsService } from './payments.service';
import { buildCheckoutPurchaseSnapshot } from './payment-order-snapshot.util';
import { computeOrderExpiresAt } from './payment-order-lifecycle.util';
import { PaymentProviderRegistry } from './providers/payment-provider.registry';

@Injectable()
export class SubscriptionService {
  private readonly logger = new Logger(SubscriptionService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly bog: BogPaymentsClient,
    private readonly paymentConfig: PaymentProviderConfig,
    @Inject(forwardRef(() => PaymentsService))
    private readonly payments: PaymentsService,
    private readonly config: ConfigService,
    private readonly providerRegistry: PaymentProviderRegistry,
  ) {}

  /**
   * After a successful INITIAL payment with saveCardForSubscription, open or
   * refresh the subscription bound to the BOG parent order id.
   */
  async upsertFromPaidOrder(orderId: string): Promise<void> {
    if (!this.paymentConfig.subscriptionsEnabled()) return;

    const order = await this.prisma.paymentOrder.findUnique({
      where: { id: orderId },
    });
    if (!order || order.status !== PaymentOrderStatus.PAID) return;

    if (order.kind === PaymentOrderKind.CARD_UPDATE && order.subscriptionId) {
      await this.applyCardUpdateFromOrder(order);
      return;
    }

    if (order.kind === PaymentOrderKind.RENEWAL && order.subscriptionId) {
      await this.advancePeriodAfterRenewal(order.subscriptionId, order);
      return;
    }

    if (order.kind !== PaymentOrderKind.INITIAL) return;
    // Replay / recovery: subscription already linked to this paid order.
    if (order.subscriptionId) return;
    if (!order.saveCardForSubscription) return;

    const durationDays = order.purchasedDurationDays;
    const periodEnd =
      durationDays != null && durationDays > 0
        ? new Date(
            (order.paidAt ?? new Date()).getTime() +
              durationDays * 24 * 60 * 60 * 1000,
          )
        : null;

    let paymentMethodId: string | null = null;
    if (order.bogOrderId || order.paymentProvider === PaymentProvider.MOCK) {
      const parentId =
        order.bogOrderId ?? `mock-parent-${order.instructorId}-${order.serviceId}`;
      const method = await this.prisma.instructorPaymentMethod.upsert({
        where: { bogParentOrderId: parentId },
        create: {
          instructorId: order.instructorId,
          provider: order.paymentProvider,
          bogParentOrderId: parentId,
          brand: order.paymentProvider === PaymentProvider.MOCK ? 'MOCK' : 'CARD',
          last4: order.paymentProvider === PaymentProvider.MOCK ? '0000' : null,
          isDefault: true,
        },
        update: {
          revokedAt: null,
          isDefault: true,
        },
      });
      paymentMethodId = method.id;

      await this.prisma.instructorPaymentMethod.updateMany({
        where: {
          instructorId: order.instructorId,
          id: { not: method.id },
          revokedAt: null,
        },
        data: { isDefault: false },
      });
    }

    const existing = await this.prisma.instructorSubscription.findFirst({
      where: {
        instructorId: order.instructorId,
        serviceId: order.serviceId,
        status: {
          in: [
            InstructorSubscriptionStatus.ACTIVE,
            InstructorSubscriptionStatus.PAST_DUE,
          ],
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const renewPrice = order.purchasedPriceGel ?? order.amountGel;
    const parentOrderId =
      order.bogOrderId ??
      (order.paymentProvider === PaymentProvider.MOCK
        ? `mock-parent-${order.instructorId}-${order.serviceId}`
        : null);

    if (existing) {
      await this.prisma.instructorSubscription.update({
        where: { id: existing.id },
        data: {
          status: InstructorSubscriptionStatus.ACTIVE,
          renewPriceGel: renewPrice,
          currentPeriodEnd: periodEnd,
          nextChargeAt: periodEnd,
          paymentMethodId: paymentMethodId ?? existing.paymentMethodId,
          bogParentOrderId: parentOrderId ?? existing.bogParentOrderId,
          cancelAtPeriodEnd: false,
          cancelledAt: null,
          consecutiveFailures: 0,
          lastChargeError: null,
        },
      });
      await this.prisma.paymentOrder.update({
        where: { id: order.id },
        data: { subscriptionId: existing.id },
      });
      return;
    }

    const created = await this.prisma.instructorSubscription.create({
      data: {
        instructorId: order.instructorId,
        serviceId: order.serviceId,
        status: InstructorSubscriptionStatus.ACTIVE,
        renewPriceGel: renewPrice,
        currentPeriodEnd: periodEnd,
        nextChargeAt: periodEnd,
        paymentMethodId,
        bogParentOrderId: parentOrderId,
      },
    });
    await this.prisma.paymentOrder.update({
      where: { id: order.id },
      data: { subscriptionId: created.id },
    });
  }

  /**
   * Redirect instructor to BOG to pay renew amount, save a new card parent,
   * and extend the current period.
   */
  async startChangeCard(user: AuthUser, subscriptionId: string) {
    if (!this.paymentConfig.subscriptionsEnabled()) {
      throw new BadRequestException('Subscriptions are disabled');
    }

    const sub = await this.prisma.instructorSubscription.findUnique({
      where: { id: subscriptionId },
      include: { service: true },
    });
    if (!sub) throw new NotFoundException('Subscription not found');
    if (user.role !== 'ADMIN' && sub.instructorId !== user.userId) {
      throw new ForbiddenException();
    }
    if (sub.status === InstructorSubscriptionStatus.CANCELLED) {
      throw new BadRequestException('Cancelled subscription cannot update card');
    }

    const appUrl = resolvePublicAppUrl(this.config);
    const apiPublicUrl =
      this.config.get<string>('API_PUBLIC_URL')?.trim().replace(/\/$/, '') ||
      'https://simdrive-pro-api.fly.dev';
    const providerContext = {
      user,
      appUrl,
      apiPublicUrl,
      saveCardForSubscription: true,
    };
    const provider = this.providerRegistry.resolveConfigured(providerContext);

    const snapshot = buildCheckoutPurchaseSnapshot({
      serviceName: sub.service.name,
      serviceSlug: sub.service.slug,
      priceGel: sub.renewPriceGel,
      durationDays: sub.service.durationDays,
    });

    const orderId = randomUUID();
    const createdAt = new Date();
    const order = await this.prisma.paymentOrder.create({
      data: {
        id: orderId,
        instructorId: sub.instructorId,
        serviceId: sub.serviceId,
        status: PaymentOrderStatus.PENDING,
        paymentProvider: provider.prismaProvider,
        kind: PaymentOrderKind.CARD_UPDATE,
        saveCardForSubscription: true,
        subscriptionId: sub.id,
        idempotencyKey: randomUUID(),
        expiresAt: computeOrderExpiresAt(
          createdAt,
          this.paymentConfig.orderTtlMinutes(),
        ),
        createdAt,
        ...snapshot,
      },
    });

    const started = await provider.startCheckout(order, providerContext);
    const updated = await this.prisma.paymentOrder.update({
      where: { id: order.id },
      data: {
        bogOrderId: started.bogOrderId ?? undefined,
        mockCompletionSecret: started.mockCompletionSecret ?? undefined,
        status: started.status,
      },
    });

    if (provider.configId === 'mock' && started.mockCompletionSecret) {
      await this.payments.fulfillPaidOrder(updated.id, {
        allowLateFulfillment: false,
      });
      return {
        orderId: updated.id,
        redirectUrl: `${appUrl}/payment/success?orderId=${encodeURIComponent(updated.id)}`,
        amountGel: updated.amountGel,
      };
    }

    return {
      orderId: updated.id,
      redirectUrl: started.redirectUrl,
      amountGel: updated.amountGel,
    };
  }

  private async applyCardUpdateFromOrder(order: {
    id: string;
    instructorId: string;
    serviceId: string;
    bogOrderId: string | null;
    paymentProvider: PaymentProvider;
    subscriptionId: string | null;
    amountGel: number;
    purchasedPriceGel: number | null;
    purchasedDurationDays: number | null;
    paidAt: Date | null;
  }) {
    if (!order.subscriptionId) return;

    const sub = await this.prisma.instructorSubscription.findUnique({
      where: { id: order.subscriptionId },
    });
    if (!sub) return;

    const oldParent = sub.bogParentOrderId;
    const newParent =
      order.bogOrderId ??
      (order.paymentProvider === PaymentProvider.MOCK
        ? `mock-parent-${order.instructorId}-${order.serviceId}-${order.id.slice(0, 8)}`
        : null);
    if (!newParent) return;
    // Already applied this card parent (replay).
    if (oldParent === newParent) return;

    const method = await this.prisma.instructorPaymentMethod.upsert({
      where: { bogParentOrderId: newParent },
      create: {
        instructorId: order.instructorId,
        provider: order.paymentProvider,
        bogParentOrderId: newParent,
        brand: order.paymentProvider === PaymentProvider.MOCK ? 'MOCK' : 'CARD',
        last4: order.paymentProvider === PaymentProvider.MOCK ? '0000' : null,
        isDefault: true,
      },
      update: {
        revokedAt: null,
        isDefault: true,
      },
    });

    await this.prisma.instructorPaymentMethod.updateMany({
      where: {
        instructorId: order.instructorId,
        id: { not: method.id },
        revokedAt: null,
      },
      data: { isDefault: false },
    });

    if (oldParent && oldParent !== newParent) {
      await this.prisma.instructorPaymentMethod.updateMany({
        where: { bogParentOrderId: oldParent },
        data: { revokedAt: new Date(), isDefault: false },
      });
      if (!oldParent.startsWith('mock-parent-')) {
        await this.bog.deleteSavedCard(oldParent);
      }
    }

    const paidAt = order.paidAt ?? new Date();
    const base =
      sub.currentPeriodEnd && sub.currentPeriodEnd.getTime() > paidAt.getTime()
        ? sub.currentPeriodEnd
        : paidAt;
    const durationDays = order.purchasedDurationDays;
    const periodEnd =
      durationDays != null && durationDays > 0
        ? new Date(base.getTime() + durationDays * 24 * 60 * 60 * 1000)
        : null;

    await this.prisma.instructorSubscription.update({
      where: { id: sub.id },
      data: {
        paymentMethodId: method.id,
        bogParentOrderId: newParent,
        renewPriceGel: order.purchasedPriceGel ?? order.amountGel,
        currentPeriodEnd: periodEnd,
        nextChargeAt: periodEnd,
        status: InstructorSubscriptionStatus.ACTIVE,
        cancelAtPeriodEnd: false,
        cancelledAt: null,
        consecutiveFailures: 0,
        lastChargeError: null,
        reminderSentForChargeAt: null,
      },
    });
  }

  private async advancePeriodAfterRenewal(
    subscriptionId: string,
    order: {
      paidAt: Date | null;
      purchasedDurationDays: number | null;
      amountGel: number;
      purchasedPriceGel: number | null;
    },
  ) {
    const sub = await this.prisma.instructorSubscription.findUnique({
      where: { id: subscriptionId },
    });
    if (!sub) return;

    const paidAt = order.paidAt ?? new Date();
    const durationDays = order.purchasedDurationDays;
    const periodEnd =
      durationDays != null && durationDays > 0
        ? new Date(paidAt.getTime() + durationDays * 24 * 60 * 60 * 1000)
        : null;

    // Replay: currentPeriodEnd already matches a full purchased period after paidAt.
    // (Claim hold only bumps nextChargeAt, not currentPeriodEnd.)
    if (
      periodEnd &&
      sub.currentPeriodEnd &&
      sub.currentPeriodEnd.getTime() >= periodEnd.getTime() - 60_000
    ) {
      if (
        sub.status !== InstructorSubscriptionStatus.ACTIVE ||
        sub.consecutiveFailures > 0 ||
        sub.lastChargeError ||
        !sub.nextChargeAt ||
        Math.abs(sub.nextChargeAt.getTime() - periodEnd.getTime()) > 60_000
      ) {
        await this.prisma.instructorSubscription.update({
          where: { id: subscriptionId },
          data: {
            status: InstructorSubscriptionStatus.ACTIVE,
            nextChargeAt: periodEnd,
            consecutiveFailures: 0,
            lastChargeError: null,
            reminderSentForChargeAt: null,
          },
        });
      }
      return;
    }

    await this.prisma.instructorSubscription.update({
      where: { id: subscriptionId },
      data: {
        status: InstructorSubscriptionStatus.ACTIVE,
        currentPeriodEnd: periodEnd,
        nextChargeAt: periodEnd,
        renewPriceGel: order.purchasedPriceGel ?? order.amountGel,
        consecutiveFailures: 0,
        lastChargeError: null,
        reminderSentForChargeAt: null,
      },
    });
  }

  /** After a declined/failed RENEWAL callback — schedule retry, do not charge again this hour. */
  async markRenewalChargeFailed(
    subscriptionId: string,
    reason: string,
  ): Promise<void> {
    const now = new Date();
    await this.prisma.instructorSubscription.updateMany({
      where: {
        id: subscriptionId,
        status: {
          in: [
            InstructorSubscriptionStatus.ACTIVE,
            InstructorSubscriptionStatus.PAST_DUE,
          ],
        },
      },
      data: {
        status: InstructorSubscriptionStatus.PAST_DUE,
        lastChargeAttemptAt: now,
        lastChargeError: reason.slice(0, 500),
        consecutiveFailures: { increment: 1 },
        nextChargeAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
      },
    });
  }

  async listMine(instructorId: string) {
    const rows = await this.prisma.instructorSubscription.findMany({
      where: { instructorId },
      orderBy: { createdAt: 'desc' },
      take: 20,
      include: {
        service: { select: { slug: true, name: true, durationDays: true } },
        paymentMethod: {
          select: {
            id: true,
            last4: true,
            brand: true,
            bogParentOrderId: true,
            revokedAt: true,
          },
        },
      },
    });
    return {
      items: rows.map((row) => this.toDto(row)),
      subscriptionsEnabled: this.paymentConfig.subscriptionsEnabled(),
    };
  }

  async cancelMine(
    user: AuthUser,
    subscriptionId: string,
    options?: { immediate?: boolean },
  ) {
    const row = await this.prisma.instructorSubscription.findUnique({
      where: { id: subscriptionId },
    });
    if (!row) throw new NotFoundException('Subscription not found');
    if (user.role !== 'ADMIN' && row.instructorId !== user.userId) {
      throw new ForbiddenException();
    }
    if (row.status === InstructorSubscriptionStatus.CANCELLED) {
      return this.getDto(subscriptionId);
    }

    if (options?.immediate) {
      await this.prisma.instructorSubscription.update({
        where: { id: subscriptionId },
        data: {
          status: InstructorSubscriptionStatus.CANCELLED,
          cancelAtPeriodEnd: false,
          cancelledAt: new Date(),
          nextChargeAt: null,
        },
      });
    } else {
      await this.prisma.instructorSubscription.update({
        where: { id: subscriptionId },
        data: {
          cancelAtPeriodEnd: true,
          cancelledAt: new Date(),
        },
      });
    }
    return this.getDto(subscriptionId);
  }

  async resumeMine(user: AuthUser, subscriptionId: string) {
    const row = await this.prisma.instructorSubscription.findUnique({
      where: { id: subscriptionId },
    });
    if (!row) throw new NotFoundException('Subscription not found');
    if (user.role !== 'ADMIN' && row.instructorId !== user.userId) {
      throw new ForbiddenException();
    }
    if (row.status === InstructorSubscriptionStatus.CANCELLED) {
      throw new BadRequestException('Cancelled subscription cannot be resumed');
    }
    await this.prisma.instructorSubscription.update({
      where: { id: subscriptionId },
      data: {
        cancelAtPeriodEnd: false,
        cancelledAt: null,
        status: InstructorSubscriptionStatus.ACTIVE,
      },
    });
    return this.getDto(subscriptionId);
  }

  /** Cron: charge due subscriptions and send reminder logs. */
  async processDueRenewals(): Promise<{ charged: number; reminded: number }> {
    if (!this.paymentConfig.subscriptionsEnabled()) {
      return { charged: 0, reminded: 0 };
    }

    const now = new Date();
    const reminderDays = this.paymentConfig.renewalReminderDays();
    const reminderHorizon = new Date(
      now.getTime() + reminderDays * 24 * 60 * 60 * 1000,
    );

    let reminded = 0;
    if (reminderDays > 0) {
      const upcoming = await this.prisma.instructorSubscription.findMany({
        where: {
          status: InstructorSubscriptionStatus.ACTIVE,
          cancelAtPeriodEnd: false,
          nextChargeAt: { gt: now, lte: reminderHorizon },
          reminderSentForChargeAt: null,
        },
        take: 50,
      });

      for (const sub of upcoming) {
        this.logger.log(
          `Renewal reminder: subscription=${sub.id} instructor=${sub.instructorId} next=${sub.nextChargeAt?.toISOString()} amount=₾${sub.renewPriceGel}`,
        );
        await this.prisma.instructorSubscription.update({
          where: { id: sub.id },
          data: { reminderSentForChargeAt: now },
        });
        reminded += 1;
      }
    }

    const due = await this.prisma.instructorSubscription.findMany({
      where: {
        status: {
          in: [
            InstructorSubscriptionStatus.ACTIVE,
            InstructorSubscriptionStatus.PAST_DUE,
          ],
        },
        cancelAtPeriodEnd: false,
        nextChargeAt: { lte: now },
        bogParentOrderId: { not: null },
      },
      take: 20,
      include: {
        service: true,
        paymentMethod: true,
      },
    });

    let charged = 0;
    for (const sub of due) {
      try {
        const submitted = await this.chargeSubscription(sub.id);
        if (submitted) charged += 1;
      } catch (error) {
        const message =
          error instanceof Error ? error.message : String(error);
        this.logger.warn(
          `Renewal charge failed for ${sub.id}: ${message}`,
        );
        await this.markRenewalChargeFailed(sub.id, message);
      }
    }

    // Cancel-at-period-end that are past nextChargeAt → CANCELLED
    await this.prisma.instructorSubscription.updateMany({
      where: {
        cancelAtPeriodEnd: true,
        status: InstructorSubscriptionStatus.ACTIVE,
        nextChargeAt: { lte: now },
      },
      data: {
        status: InstructorSubscriptionStatus.CANCELLED,
        nextChargeAt: null,
      },
    });

    return { charged, reminded };
  }

  /**
   * Claims a due subscription and submits one bank charge for the billing period.
   * @returns false when skipped (already claimed / open renewal / not chargeable).
   */
  async chargeSubscription(subscriptionId: string): Promise<boolean> {
    const now = new Date();
    const holdUntil = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    const sub = await this.prisma.instructorSubscription.findUnique({
      where: { id: subscriptionId },
      include: { service: true, paymentMethod: true },
    });
    if (!sub || !sub.bogParentOrderId) {
      throw new BadRequestException('Subscription not chargeable');
    }
    if (sub.cancelAtPeriodEnd) {
      throw new BadRequestException('Subscription is cancelling');
    }
    if (
      !sub.nextChargeAt ||
      sub.nextChargeAt.getTime() > now.getTime() ||
      (sub.status !== InstructorSubscriptionStatus.ACTIVE &&
        sub.status !== InstructorSubscriptionStatus.PAST_DUE)
    ) {
      return false;
    }

    const openRenewal = await this.prisma.paymentOrder.findFirst({
      where: {
        subscriptionId: sub.id,
        kind: PaymentOrderKind.RENEWAL,
        status: {
          in: [
            PaymentOrderStatus.PENDING,
            PaymentOrderStatus.AWAITING_PAYMENT,
          ],
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    if (openRenewal) {
      this.logger.log(
        `Skipping renewal charge for ${sub.id}: open order ${openRenewal.id}`,
      );
      return false;
    }

    // Stable for this due period (original nextChargeAt before claim hold).
    const periodKey = sub.nextChargeAt.toISOString();
    const idempotencyKey = `renewal:${sub.id}:${periodKey}`;

    const existingByKey = await this.prisma.paymentOrder.findUnique({
      where: { idempotencyKey },
    });
    if (
      existingByKey &&
      (existingByKey.status === PaymentOrderStatus.PAID ||
        existingByKey.status === PaymentOrderStatus.AWAITING_PAYMENT ||
        existingByKey.status === PaymentOrderStatus.PENDING)
    ) {
      this.logger.log(
        `Skipping renewal charge for ${sub.id}: idempotent order ${existingByKey.id}`,
      );
      return false;
    }

    const claimed = await this.prisma.instructorSubscription.updateMany({
      where: {
        id: subscriptionId,
        cancelAtPeriodEnd: false,
        nextChargeAt: sub.nextChargeAt,
        bogParentOrderId: { not: null },
        status: {
          in: [
            InstructorSubscriptionStatus.ACTIVE,
            InstructorSubscriptionStatus.PAST_DUE,
          ],
        },
      },
      data: {
        lastChargeAttemptAt: now,
        nextChargeAt: holdUntil,
      },
    });
    if (claimed.count === 0) {
      return false;
    }

    const snapshot = buildCheckoutPurchaseSnapshot({
      serviceName: sub.service.name,
      serviceSlug: sub.service.slug,
      priceGel: sub.renewPriceGel,
      durationDays: sub.service.durationDays,
    });

    const apiPublicUrl =
      this.config.get<string>('API_PUBLIC_URL')?.trim().replace(/\/$/, '') ||
      'https://simdrive-pro-api.fly.dev';

    const isMockParent = sub.bogParentOrderId.startsWith('mock-parent-');

    let order = existingByKey;
    if (!order) {
      order = await this.prisma.paymentOrder.create({
        data: {
          id: randomUUID(),
          instructorId: sub.instructorId,
          serviceId: sub.serviceId,
          status: PaymentOrderStatus.AWAITING_PAYMENT,
          paymentProvider: isMockParent
            ? PaymentProvider.MOCK
            : PaymentProvider.BOG,
          kind: PaymentOrderKind.RENEWAL,
          saveCardForSubscription: false,
          subscriptionId: sub.id,
          idempotencyKey,
          ...snapshot,
        },
      });
    } else {
      order = await this.prisma.paymentOrder.update({
        where: { id: order.id },
        data: {
          status: PaymentOrderStatus.AWAITING_PAYMENT,
          failureReason: null,
          ...snapshot,
        },
      });
    }

    if (isMockParent) {
      await this.payments.fulfillPaidOrder(order.id, {
        allowLateFulfillment: true,
      });
      return true;
    }

    const bog = await this.bog.subscribeCharge({
      parentBogOrderId: sub.bogParentOrderId,
      externalOrderId: order.id,
      callbackUrl: `${apiPublicUrl}/payments/bog/callback`,
      idempotencyKey,
    });

    await this.prisma.paymentOrder.update({
      where: { id: order.id },
      data: { bogOrderId: bog.bogOrderId },
    });
    return true;
  }

  private async getDto(id: string) {
    const row = await this.prisma.instructorSubscription.findUnique({
      where: { id },
      include: {
        service: { select: { slug: true, name: true, durationDays: true } },
        paymentMethod: {
          select: {
            id: true,
            last4: true,
            brand: true,
            bogParentOrderId: true,
            revokedAt: true,
          },
        },
      },
    });
    if (!row) throw new NotFoundException('Subscription not found');
    return this.toDto(row);
  }

  private toDto(
    row: Prisma.InstructorSubscriptionGetPayload<{
      include: {
        service: { select: { slug: true; name: true; durationDays: true } };
        paymentMethod: {
          select: {
            id: true;
            last4: true;
            brand: true;
            bogParentOrderId: true;
            revokedAt: true;
          };
        };
      };
    }>,
  ) {
    return {
      id: row.id,
      status: row.status,
      renewPriceGel: row.renewPriceGel,
      currentPeriodEnd: row.currentPeriodEnd?.toISOString() ?? null,
      nextChargeAt: row.nextChargeAt?.toISOString() ?? null,
      cancelAtPeriodEnd: row.cancelAtPeriodEnd,
      cancelledAt: row.cancelledAt?.toISOString() ?? null,
      consecutiveFailures: row.consecutiveFailures,
      lastChargeError: row.lastChargeError,
      service: {
        id: row.serviceId,
        slug: row.service.slug,
        name: row.service.name,
        durationDays: row.service.durationDays,
      },
      paymentMethod: row.paymentMethod
        ? {
            id: row.paymentMethod.id,
            last4: row.paymentMethod.last4,
            brand: row.paymentMethod.brand,
            revoked: Boolean(row.paymentMethod.revokedAt),
          }
        : null,
    };
  }
}