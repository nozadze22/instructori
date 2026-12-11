import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
  forwardRef,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  PaymentOrderKind,
  PaymentOrderStatus,
  PaymentProvider,
  Prisma,
} from '@prisma/client';
import { randomUUID } from 'crypto';
import { resolvePublicAppUrl } from '../../lib/public-app-url';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthUser } from '../auth/dto/auth-types';
import { InstructorEntitlementsService } from '../platform-services/instructor-entitlements.service';
import { PlatformServicesService } from '../platform-services/platform-services.service';
import { BogPaymentsClient } from './bog/bog-payments.client';
import {
  parseBogPaymentCallback,
  parseBogReceipt,
  verifyBogCallbackSignature,
} from './bog/bog-callback.util';
import type {
  CompleteMockPaymentDto,
  ListPaymentInvoicesQueryDto,
  PaymentInvoicePeriod,
} from './dto/payments.dto';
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
import { SubscriptionService } from './subscription.service';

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
    @Inject(forwardRef(() => SubscriptionService))
    private readonly subscriptions: SubscriptionService,
    private readonly bogClient: BogPaymentsClient,
  ) {}

  async getOfferForInstructor(instructorId: string, serviceSlug: string) {
    return this.entitlements.resolveOffer(instructorId, serviceSlug);
  }

  listMyEntitlements(instructorId: string) {
    return this.entitlements.listMine(instructorId);
  }

  async listMyInvoices(
    instructorId: string,
    query?: { page?: number; pageSize?: number },
  ) {
    const { page, pageSize, skip } = this.invoicePagination(query);
    const where = {
      instructorId,
      status: PaymentOrderStatus.PAID,
      invoiceNumber: { not: null },
    } as const;
    const [total, rows] = await Promise.all([
      this.prisma.paymentOrder.count({ where }),
      this.prisma.paymentOrder.findMany({
        where,
        orderBy: { paidAt: 'desc' },
        skip,
        take: pageSize,
      }),
    ]);
    return this.invoiceListResult(
      rows.map((order) => this.toInvoiceDto(order)),
      total,
      page,
      pageSize,
    );
  }

  async listAllInvoices(query: ListPaymentInvoicesQueryDto = {}) {
    const { page, pageSize, skip } = this.invoicePagination(query);
    const where = this.buildAdminInvoiceWhere(query);
    const sort = query.sort ?? 'paidAt';
    const order = query.order ?? 'desc';
    const orderBy =
      sort === 'amountGel'
        ? { amountGel: order }
        : { paidAt: order };

    const [total, rows, amountBounds] = await Promise.all([
      this.prisma.paymentOrder.count({ where }),
      this.prisma.paymentOrder.findMany({
        where,
        orderBy,
        skip,
        take: pageSize,
        include: {
          instructor: {
            select: {
              id: true,
              fullName: true,
              email: true,
              profile: { select: { avatarUrl: true } },
            },
          },
        },
      }),
      this.prisma.paymentOrder.aggregate({
        where: {
          status: PaymentOrderStatus.PAID,
          invoiceNumber: { not: null },
        },
        _min: { amountGel: true },
        _max: { amountGel: true },
      }),
    ]);
    return {
      ...this.invoiceListResult(
        rows.map((order) => ({
          ...this.toInvoiceDto(order),
          instructor: {
            id: order.instructor.id,
            fullName: order.instructor.fullName,
            email: order.instructor.email,
            avatarUrl: order.instructor.profile?.avatarUrl ?? null,
          },
        })),
        total,
        page,
        pageSize,
      ),
      amountBounds: {
        min: amountBounds._min.amountGel ?? 0,
        max: amountBounds._max.amountGel ?? 0,
      },
    };
  }

  async listInvoiceInstructorOptions() {
    const rows = await this.prisma.paymentOrder.findMany({
      where: {
        status: PaymentOrderStatus.PAID,
        invoiceNumber: { not: null },
      },
      distinct: ['instructorId'],
      select: {
        instructor: {
          select: { id: true, fullName: true, email: true },
        },
      },
      orderBy: { instructor: { fullName: 'asc' } },
      take: 300,
    });
    return {
      instructors: rows.map((row) => row.instructor),
    };
  }

  private buildAdminInvoiceWhere(
    query: ListPaymentInvoicesQueryDto,
  ): Prisma.PaymentOrderWhereInput {
    const where: Prisma.PaymentOrderWhereInput = {
      status: PaymentOrderStatus.PAID,
      invoiceNumber: { not: null },
    };

    const q = query.q?.trim();
    if (query.instructorId) {
      where.instructorId = query.instructorId;
    }
    if (q) {
      where.instructor = {
        is: {
          OR: [
            { fullName: { contains: q, mode: 'insensitive' } },
            { email: { contains: q, mode: 'insensitive' } },
          ],
        },
      };
    }

    const paidAtFilter = this.invoicePaidAtFilter(query.period ?? 'all');
    if (paidAtFilter) {
      where.paidAt = paidAtFilter;
    }

    if (query.amountMin != null || query.amountMax != null) {
      where.amountGel = {
        ...(query.amountMin != null ? { gte: query.amountMin } : {}),
        ...(query.amountMax != null ? { lte: query.amountMax } : {}),
      };
    }

    return where;
  }

  private invoicePaidAtFilter(
    period: PaymentInvoicePeriod,
  ): Prisma.DateTimeNullableFilter | undefined {
    if (period === 'all') return undefined;
    const now = new Date();
    if (period === '7d') {
      const since = new Date(now);
      since.setDate(since.getDate() - 7);
      return { gte: since };
    }
    if (period === '30d') {
      const since = new Date(now);
      since.setDate(since.getDate() - 30);
      return { gte: since };
    }
    const before = new Date(now);
    before.setDate(before.getDate() - 30);
    return { lt: before };
  }

  private invoicePagination(query?: { page?: number; pageSize?: number }) {
    const page = Math.max(1, Number(query?.page) || 1);
    const pageSize = Math.min(50, Math.max(1, Number(query?.pageSize) || 6));
    const skip = (page - 1) * pageSize;
    return { page, pageSize, skip };
  }

  private invoiceListResult<T>(
    items: T[],
    total: number,
    page: number,
    pageSize: number,
  ) {
    const totalPages = total === 0 ? 0 : Math.ceil(total / pageSize);
    return { items, total, page, pageSize, totalPages };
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

    const synced = await this.syncOpenBogOrderFromReceipt(order);
    if (synced) {
      const fresh = await this.prisma.paymentOrder.findUnique({
        where: { id: orderId },
        include: {
          service: {
            select: { slug: true, name: true, durationDays: true },
          },
        },
      });
      if (fresh) {
        return this.toOrderHistoryDto(fresh);
      }
    }

    return this.toOrderHistoryDto(order);
  }

  /**
   * BOG redirect does not confirm payment — only callback or receipt API does.
   * Poll receipt when the success page loads and callback was missing.
   */
  private async syncOpenBogOrderFromReceipt(order: {
    id: string;
    status: PaymentOrderStatus;
    paymentProvider: PaymentProvider;
    bogOrderId: string | null;
    entitlementId: string | null;
  }): Promise<boolean> {
    if (order.paymentProvider !== PaymentProvider.BOG) {
      return false;
    }
    if (!order.bogOrderId?.trim()) {
      return false;
    }
    if (order.entitlementId || order.status === PaymentOrderStatus.PAID) {
      return false;
    }
    if (!isOrderOpenForPayment(order.status)) {
      return false;
    }
    if (!this.bogClient.isConfigured()) {
      return false;
    }

    try {
      const receipt = await this.bogClient.getReceipt(order.bogOrderId);
      const parsed = parseBogReceipt(receipt);
      if (!parsed.isPaid) {
        return false;
      }
      await this.fulfillPaidOrder(order.id, {
        bogPaymentStatus: parsed.paymentStatus ?? 'completed',
        callbackPayload: { source: 'bog_receipt_sync', receipt },
        allowLateFulfillment: true,
      });
      return true;
    } catch (error) {
      this.logger.warn(
        `BOG receipt sync failed for order ${order.id}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return false;
    }
  }

  async createCheckout(
    user: AuthUser,
    serviceSlug: string,
    options?: { saveCardForSubscription?: boolean },
  ) {
    if (user.role !== 'INSTRUCTOR' && user.role !== 'ADMIN') {
      throw new ForbiddenException('Instructors only');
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
    if (offer.purchaseBlockedReason === 'FREE_PACKAGE') {
      throw new BadRequestException(
        'უფასო პაკეტით უკვე სარგებლობ — გადახდა საჭირო არ არის',
      );
    }
    if (offer.finalPriceGel <= 0) {
      throw new BadRequestException('This service has no payable price');
    }

    const saveCardForSubscription =
      Boolean(options?.saveCardForSubscription) &&
      this.paymentProviderConfig.subscriptionsEnabled();

    const appUrl = resolvePublicAppUrl(this.config);
    const apiPublicUrl = this.apiPublicUrl();
    const providerContext = {
      user,
      appUrl,
      apiPublicUrl,
      saveCardForSubscription,
    };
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

    let order;
    try {
      order = await this.prisma.paymentOrder.create({
        data: {
          id: orderId,
          instructorId,
          serviceId: service.id,
          status: PaymentOrderStatus.PENDING,
          paymentProvider: provider.prismaProvider,
          saveCardForSubscription,
          expiresAt,
          idempotencyKey,
          createdAt,
          ...snapshot,
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        this.logger.error(
          `PaymentOrder create failed (${error.code}): ${error.message}`,
        );
        throw new ServiceUnavailableException(
          'Payment is temporarily unavailable. Try again later.',
        );
      }
      throw error;
    }

    try {
      const started = await provider.startCheckout(order, providerContext);
      const saveCardApplied =
        started.saveCardForSubscription ?? saveCardForSubscription;

      const updated = await this.prisma.paymentOrder.update({
        where: { id: order.id },
        data: {
          bogOrderId: started.bogOrderId ?? undefined,
          mockCompletionSecret: started.mockCompletionSecret ?? undefined,
          status: started.status,
          saveCardForSubscription: saveCardApplied,
        },
      });

      // Dev mock: fulfill immediately and send the instructor to the success page
      // (no real bank redirect). Production never uses PAYMENT_PROVIDER=mock.
      if (
        provider.configId === 'mock' &&
        started.mockCompletionSecret
      ) {
        await this.fulfillPaidOrder(updated.id, {
          allowLateFulfillment: false,
        });
        return {
          orderId: updated.id,
          redirectUrl: `${appUrl}/payment/success?orderId=${encodeURIComponent(updated.id)}`,
          amountGel: updated.amountGel,
          serviceSlug: order.purchasedServiceSlug!,
          serviceName: order.purchasedServiceName!,
          provider: updated.paymentProvider,
          expiresAt: updated.expiresAt?.toISOString() ?? null,
          mockCheckoutToken: started.mockCompletionSecret,
        };
      }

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
      const reason =
        error instanceof Error ? error.message : 'checkout failed';
      this.logger.error(
        `Checkout failed for order ${order.id}: ${reason}`,
        error instanceof Error ? error.stack : undefined,
      );
      await this.prisma.paymentOrder.update({
        where: { id: order.id },
        data: {
          status: PaymentOrderStatus.FAILED,
          failureReason: reason.slice(0, 500),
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

    const failed = await this.prisma.paymentOrder.updateMany({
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

    if (
      failed.count > 0 &&
      order.kind === PaymentOrderKind.RENEWAL &&
      order.subscriptionId
    ) {
      await this.subscriptions.markRenewalChargeFailed(
        order.subscriptionId,
        bogPaymentStatus ?? 'payment not completed',
      );
    }
  }

  async fulfillPaidOrder(
    orderId: string,
    options: FulfillPaidOrderOptions = {},
  ) {
    let didGrantEntitlement = false;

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
          invoiceNumber:
            order.invoiceNumber ??
            this.invoiceNumberFor(order.id, order.paidAt ?? paidAt),
          fulfilledAt: order.fulfilledAt ?? paidAt,
          bogPaymentStatus: options.bogPaymentStatus ?? order.bogPaymentStatus,
          callbackPayload:
            options.callbackPayload !== undefined
              ? (options.callbackPayload as Prisma.JsonObject)
              : undefined,
        },
      });
        }
        if (this.shouldActivateInstructorAfterPayment(order.paymentProvider)) {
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
          invoiceNumber:
            order.invoiceNumber ?? this.invoiceNumberFor(order.id, paidAt),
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

      if (this.shouldActivateInstructorAfterPayment(order.paymentProvider)) {
        await this.activateInstructorFromRealBogPayment(
          tx,
          order.instructorId,
        );
      }
      didGrantEntitlement = true;
    });

    if (!didGrantEntitlement) {
      return;
    }

    try {
      await this.subscriptions.upsertFromPaidOrder(orderId);
    } catch (error) {
      this.logger.warn(
        `Subscription upsert after fulfill failed for ${orderId}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  /**
   * BOG always activates. MOCK only in local/dev (not production, not jest `test`)
   * so instructors can complete the full package flow without real bank keys.
   */
  private shouldActivateInstructorAfterPayment(
    provider: PaymentProvider,
  ): boolean {
    if (provider === PaymentProvider.BOG) {
      return true;
    }
    if (provider !== PaymentProvider.MOCK) {
      return false;
    }
    if (this.paymentProviderConfig.isProduction()) {
      return false;
    }
    const nodeEnv = this.config.get<string>('NODE_ENV')?.trim() ?? '';
    return nodeEnv !== 'test';
  }

  /**
   * Activates a PENDING instructor after a successful payable checkout.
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

  private invoiceNumberFor(orderId: string, paidAt: Date) {
    const year = paidAt.getUTCFullYear();
    const token = orderId.replace(/-/g, '').slice(0, 8).toUpperCase();
    return `INV-${year}-${token}`;
  }

  private toInvoiceDto(order: {
    id: string;
    invoiceNumber: string | null;
    amountGel: number;
    currency: string;
    purchasedServiceName: string | null;
    purchasedDurationDays: number | null;
    paidAt: Date | null;
    paymentProvider: PaymentProvider;
  }) {
    return {
      id: order.id,
      invoiceNumber: order.invoiceNumber,
      amountGel: order.amountGel,
      currency: order.currency,
      serviceName: order.purchasedServiceName,
      durationDays: order.purchasedDurationDays,
      paidAt: order.paidAt?.toISOString() ?? null,
      paymentProvider: order.paymentProvider,
    };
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