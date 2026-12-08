import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PaymentOrderStatus, PaymentProvider, Prisma } from '@prisma/client';
import { randomUUID } from 'crypto';
import { resolvePublicAppUrl } from '../../lib/public-app-url';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthUser } from '../auth/dto/auth-types';
import { InstructorEntitlementsService } from '../platform-services/instructor-entitlements.service';
import { PlatformServicesService } from '../platform-services/platform-services.service';
import {
  parseBogPaymentCallback,
  verifyBogCallbackSignature,
} from './bog/bog-callback.util';
import type { CompleteMockPaymentDto } from './dto/payments.dto';
import {
  buildCheckoutPurchaseSnapshot,
  isLegacyOrderWithoutSnapshot,
  paymentOrderHistoryView,
  resolveFulfillmentDurationDays,
} from './payment-order-snapshot.util';
import { PaymentOrderExpirationService } from './payment-order-expiration.service';
import {
  computeOrderExpiresAt,
  isOrderExpiredByTime,
  isOrderOpenForPayment,
  shouldIgnoreFailureCallback,
} from './payment-order-lifecycle.util';
import { PaymentProviderConfig } from './payment-provider.config';
import {
  mockCheckoutTokensEqual,
  sanitizePaymentOrderForClient,
} from './payment-order-client.util';
import { PaymentProviderRegistry } from './providers/payment-provider.registry';

export type FulfillPaidOrderOptions = {
  bogPaymentStatus?: string;
  callbackPayload?: unknown;
  /**
   * Bank-confirmed payments may arrive after the checkout session expired.
   * Mock completion never sets this flag.
   */
  allowLateFulfillment?: boolean;
};

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly platformServices: PlatformServicesService,
    private readonly entitlements: InstructorEntitlementsService,
    private readonly providerRegistry: PaymentProviderRegistry,
    private readonly paymentProviderConfig: PaymentProviderConfig,
    private readonly orderExpiration: PaymentOrderExpirationService,
  ) {}

  async getOfferForInstructor(instructorId: string, serviceSlug: string) {
    return this.entitlements.resolveOffer(instructorId, serviceSlug);
  }

  async listMyOrders(instructorId: string) {
    const rows = await this.prisma.paymentOrder.findMany({
      where: { instructorId },
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: {
        service: {
          select: { slug: true, name: true, durationDays: true },
        },
      },
    });
    return rows.map((order) => this.toOrderHistoryDto(order));
  }

  async getOrderForInstructor(orderId: string, user: AuthUser) {
    const order = await this.prisma.paymentOrder.findUnique({
      where: { id: orderId },
      include: {
        service: {
          select: { slug: true, name: true, durationDays: true },
        },
      },
    });
    if (!order) throw new NotFoundException('Order not found');
    if (user.role !== 'ADMIN' && order.instructorId !== user.userId) {
      throw new ForbiddenException();
    }
    return this.toOrderHistoryDto(order);
  }

  async createCheckout(user: AuthUser, serviceSlug: string) {
    if (user.role !== 'INSTRUCTOR' && user.role !== 'ADMIN') {
      throw new ForbiddenException('Instructors only');
    }

    if (user.bankDemoAccessEnabled) {
      throw new BadRequestException(
        'This account uses bank demo checkout — complete payment from the demo flow',
      );
    }

    const service = await this.platformServices.getBySlug(serviceSlug);
    if (!service.isActive) {
      throw new BadRequestException('Service is not available for purchase');
    }

    const instructorId = user.userId;
    const offer = await this.entitlements.resolveOffer(
      instructorId,
      serviceSlug,
    );
    if (offer.finalPriceGel <= 0) {
      throw new BadRequestException('This service has no payable price');
    }

    const appUrl = resolvePublicAppUrl(this.config);
    const apiPublicUrl = this.apiPublicUrl();
    const providerContext = { user, appUrl, apiPublicUrl };
    const provider = this.providerRegistry.resolveConfigured(providerContext);

    const orderId = randomUUID();
    const idempotencyKey = randomUUID();
    const createdAt = new Date();
    const expiresAt = computeOrderExpiresAt(
      createdAt,
      this.paymentProviderConfig.orderTtlMinutes(),
    );

    const snapshot = buildCheckoutPurchaseSnapshot({
      serviceName: service.name,
      serviceSlug: service.slug,
      priceGel: offer.finalPriceGel,
      durationDays: service.durationDays,
    });

    const order = await this.prisma.paymentOrder.create({
      data: {
        id: orderId,
        instructorId,
        serviceId: service.id,
        status: PaymentOrderStatus.PENDING,
        paymentProvider: provider.prismaProvider,
        expiresAt,
        idempotencyKey,
        createdAt,
        ...snapshot,
      },
    });

    try {
      const started = await provider.startCheckout(order, providerContext);

      const updated = await this.prisma.paymentOrder.update({
        where: { id: order.id },
        data: {
          bogOrderId: started.bogOrderId ?? undefined,
          mockCompletionSecret: started.mockCompletionSecret ?? undefined,
          status: started.status,
        },
      });

      return {
        orderId: updated.id,
        redirectUrl: started.redirectUrl,
        amountGel: updated.amountGel,
        serviceSlug: order.purchasedServiceSlug!,
        serviceName: order.purchasedServiceName!,
        provider: updated.paymentProvider,
        expiresAt: updated.expiresAt?.toISOString() ?? null,
        ...(started.mockCompletionSecret
          ? { mockCheckoutToken: started.mockCompletionSecret }
          : {}),
      };
    } catch (error) {
      await this.prisma.paymentOrder.update({
        where: { id: order.id },
        data: {
          status: PaymentOrderStatus.FAILED,
          failureReason:
            error instanceof Error ? error.message : 'checkout failed',
        },
      });
      if (error instanceof ServiceUnavailableException) {
        throw error;
      }
      throw new ServiceUnavailableException(
        'Could not start payment. Try again later.',
      );
    }
  }

  async getMockCheckoutInfo(orderId: string, user: AuthUser) {
    if (!this.paymentProviderConfig.canUserAccessMockPayment(user)) {
      throw new ForbiddenException('Mock payment is not available');
    }

    const order = await this.assertMockOrderOwner(orderId, user);
    return {
      orderId: order.id,
      status: order.status,
      amountGel: order.amountGel,
      expiresAt: order.expiresAt?.toISOString() ?? null,
      paymentProvider: order.paymentProvider,
      serviceSlug: order.purchasedServiceSlug,
      serviceName: order.purchasedServiceName,
    };
  }

  async completeMockPayment(
    orderId: string,
    user: AuthUser,
    dto: CompleteMockPaymentDto,
  ) {
    if (!this.paymentProviderConfig.canUserAccessMockPayment(user)) {
      throw new ForbiddenException('Mock payment is not available');
    }

    const order = await this.assertMockOrderOwner(orderId, user);

    if (order.paymentProvider !== PaymentProvider.MOCK) {
      throw new BadRequestException('Order is not a mock payment checkout');
    }

    if (
      !order.mockCompletionSecret ||
      !mockCheckoutTokensEqual(
        order.mockCompletionSecret,
        dto.mockCheckoutToken,
      )
    ) {
      throw new ForbiddenException('Invalid mock checkout token');
    }

    if (order.entitlementId || order.status === PaymentOrderStatus.PAID) {
      return { ok: true as const, status: PaymentOrderStatus.PAID };
    }

    if (
      order.status === PaymentOrderStatus.EXPIRED ||
      order.status === PaymentOrderStatus.CANCELLED
    ) {
      throw new BadRequestException('Order cannot be completed in its current state');
    }

    if (
      order.status === PaymentOrderStatus.FAILED &&
      dto.outcome === 'success'
    ) {
      throw new BadRequestException('Order payment already failed');
    }

    if (isOrderExpiredByTime(order.expiresAt)) {
      await this.orderExpiration.expireOrderIfDue(order.id);
      throw new BadRequestException('Order has expired');
    }

    if (!isOrderOpenForPayment(order.status)) {
      throw new BadRequestException('Order cannot be paid in its current state');
    }

    if (dto.outcome === 'failure') {
      const updated = await this.prisma.paymentOrder.updateMany({
        where: {
          id: order.id,
          entitlementId: null,
          status: {
            in: [
              PaymentOrderStatus.PENDING,
              PaymentOrderStatus.AWAITING_PAYMENT,
            ],
          },
        },
        data: {
          status: PaymentOrderStatus.FAILED,
          failureReason: 'mock payment declined',
        },
      });
      if (updated.count === 0) {
        throw new BadRequestException(
          'Order cannot be completed in its current state',
        );
      }
      return { ok: true as const, status: PaymentOrderStatus.FAILED };
    }

    await this.fulfillPaidOrder(order.id, { allowLateFulfillment: false });
    return { ok: true as const, status: PaymentOrderStatus.PAID };
  }

  async handleBogCallback(rawBody: Buffer, signature: string | undefined) {
    const publicKey = this.paymentProviderConfig.bogCallbackPublicKey();
    if (publicKey) {
      const ok = verifyBogCallbackSignature(rawBody, signature, publicKey);
      if (!ok) {
        this.logger.warn('BOG callback signature verification failed');
        throw new ForbiddenException('Invalid callback signature');
      }
    } else if (this.paymentProviderConfig.isProduction()) {
      this.logger.error(
        'BOG callback rejected: BOG_CALLBACK_PUBLIC_KEY is not configured',
      );
      throw new ServiceUnavailableException(
        'Payment callbacks are not configured',
      );
    } else {
      this.logger.warn(
        'BOG_CALLBACK_PUBLIC_KEY unset — accepting callback without signature verify',
      );
    }

    let payload: unknown;
    try {
      payload = JSON.parse(rawBody.toString('utf8'));
    } catch {
      throw new BadRequestException('Invalid callback JSON');
    }

    const parsed = parseBogPaymentCallback(payload);
    await this.applyPaymentUpdate({
      bogOrderId: parsed.bogOrderId,
      externalOrderId: parsed.externalOrderId,
      paymentStatus: parsed.paymentStatus,
      isPaid: parsed.isPaid,
      callbackPayload: payload,
    });
  }

  private async applyPaymentUpdate(input: {
    bogOrderId: string | null;
    externalOrderId: string | null;
    paymentStatus: string | null;
    isPaid: boolean;
    callbackPayload: unknown;
  }) {
    const order =
      (input.externalOrderId
        ? await this.prisma.paymentOrder.findUnique({
            where: { id: input.externalOrderId },
          })
        : null) ??
      (input.bogOrderId
        ? await this.prisma.paymentOrder.findUnique({
            where: { bogOrderId: input.bogOrderId },
          })
        : null);

    if (!order) {
      this.logger.warn('BOG callback for unknown order');
      return;
    }

    const bogPaymentStatus = input.paymentStatus ?? undefined;

    if (input.isPaid) {
      if (order.paymentProvider !== PaymentProvider.BOG) {
        this.logger.warn(
          `Ignoring BOG paid callback for non-BOG order ${order.id}`,
        );
        return;
      }
      await this.fulfillPaidOrder(order.id, {
        bogPaymentStatus,
        callbackPayload: input.callbackPayload,
        allowLateFulfillment: true,
      });
      return;
    }

    if (
      shouldIgnoreFailureCallback(
        order.status,
        Boolean(order.entitlementId),
      )
    ) {
      return;
    }

    await this.prisma.paymentOrder.updateMany({
      where: {
        id: order.id,
        entitlementId: null,
        status: {
          in: [
            PaymentOrderStatus.PENDING,
            PaymentOrderStatus.AWAITING_PAYMENT,
            PaymentOrderStatus.FAILED,
          ],
        },
      },
      data: {
        bogPaymentStatus,
        status: PaymentOrderStatus.FAILED,
        failureReason: bogPaymentStatus ?? 'payment not completed',
        callbackPayload: input.callbackPayload as Prisma.JsonObject,
      },
    });
  }

  async fulfillPaidOrder(
    orderId: string,
    options: FulfillPaidOrderOptions = {},
  ) {
    await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw(
        Prisma.sql`SELECT id FROM "PaymentOrder" WHERE id = ${orderId} FOR UPDATE`,
      );

      const order = await tx.paymentOrder.findUnique({ where: { id: orderId } });
      if (!order) {
        return;
      }

      const paidAt = order.paidAt ?? new Date();

      if (order.entitlementId) {
        if (
          order.status !== PaymentOrderStatus.PAID ||
          !order.fulfilledAt ||
          options.bogPaymentStatus !== undefined ||
          options.callbackPayload !== undefined
        ) {
          await tx.paymentOrder.update({
            where: { id: order.id },
            data: {
              status: PaymentOrderStatus.PAID,
              paidAt: order.paidAt ?? paidAt,
              fulfilledAt: order.fulfilledAt ?? paidAt,
              bogPaymentStatus: options.bogPaymentStatus ?? order.bogPaymentStatus,
              callbackPayload:
                options.callbackPayload !== undefined
                  ? (options.callbackPayload as Prisma.JsonObject)
                  : undefined,
            },
          });
        }
        if (order.paymentProvider === PaymentProvider.BOG) {
          await this.activateInstructorFromRealBogPayment(
            tx,
            order.instructorId,
          );
        }
        return;
      }

      if (order.status === PaymentOrderStatus.PAID) {
        return;
      }

      if (!options.allowLateFulfillment) {
        if (order.status === PaymentOrderStatus.EXPIRED) {
          this.logger.warn(
            `Refusing fulfillment for expired order ${orderId}`,
          );
          return;
        }
        if (
          order.status === PaymentOrderStatus.FAILED ||
          order.status === PaymentOrderStatus.CANCELLED
        ) {
          return;
        }
        if (
          isOrderExpiredByTime(order.expiresAt, paidAt) &&
          isOrderOpenForPayment(order.status)
        ) {
          return;
        }
      }

      let catalogDurationDays: number | null = null;
      if (isLegacyOrderWithoutSnapshot(order)) {
        const catalogService = await this.platformServices.getById(
          order.serviceId,
        );
        catalogDurationDays = catalogService.durationDays;
      }
      const purchasedDurationDays = resolveFulfillmentDurationDays(
        order,
        catalogDurationDays,
      );

      const confirmedAt = paidAt;
      const entitlement = await this.entitlements.grantFromPayment(
        {
          instructorId: order.instructorId,
          serviceId: order.serviceId,
          paymentOrderId: order.id,
          paidAmountGel: order.purchasedPriceGel ?? order.amountGel,
          purchasedDurationDays,
          purchasedServiceName: order.purchasedServiceName,
          purchasedServiceSlug: order.purchasedServiceSlug,
        },
        { tx, confirmedAt },
      );

      await tx.paymentOrder.update({
        where: { id: order.id },
        data: {
          status: PaymentOrderStatus.PAID,
          paidAt,
          fulfilledAt: paidAt,
          bogPaymentStatus: options.bogPaymentStatus ?? order.bogPaymentStatus,
          entitlementId: entitlement.id,
          ...(options.callbackPayload !== undefined
            ? {
                callbackPayload: options.callbackPayload as Prisma.JsonObject,
              }
            : {}),
        },
      });

      if (order.paymentProvider === PaymentProvider.BOG) {
        await this.activateInstructorFromRealBogPayment(
          tx,
          order.instructorId,
        );
      }
    });
  }

  /**
   * Only real BOG fulfillment may auto-activate a PENDING instructor account.
   */
  private async activateInstructorFromRealBogPayment(
    tx: Prisma.TransactionClient,
    instructorId: string,
  ) {
    await tx.user.updateMany({
      where: {
        id: instructorId,
        role: 'INSTRUCTOR',
        accessStatus: { not: 'BLOCKED' },
      },
      data: {
        accessStatus: 'ACTIVE',
        accessSource: 'PAYMENT',
        accessGrantedAt: new Date(),
      },
    });
  }

  private async assertMockOrderOwner(orderId: string, user: AuthUser) {
    const order = await this.prisma.paymentOrder.findUnique({
      where: { id: orderId },
    });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    if (order.instructorId !== user.userId) {
      throw new ForbiddenException();
    }
    return order;
  }

  private toOrderHistoryDto(
    order: Prisma.PaymentOrderGetPayload<{
      include: {
        service: { select: { slug: true; name: true; durationDays: true } };
      };
    }>,
  ) {
    const history = paymentOrderHistoryView(order);
    return sanitizePaymentOrderForClient({
      ...order,
      amountGel: order.amountGel,
      purchasedServiceName: order.purchasedServiceName,
      purchasedServiceSlug: order.purchasedServiceSlug,
      purchasedPriceGel: order.purchasedPriceGel,
      purchasedDurationDays: order.purchasedDurationDays,
      service: {
        slug: history.serviceSlug,
        name: history.serviceName,
        durationDays: history.durationDays,
      },
    });
  }

  private apiPublicUrl(): string {
    const fromEnv = this.config.get<string>('API_PUBLIC_URL')?.trim();
    if (fromEnv) return fromEnv.replace(/\/$/, '');
    return 'https://simdrive-pro-api.fly.dev';
  }
}