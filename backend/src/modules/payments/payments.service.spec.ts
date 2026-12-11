import { PaymentOrderStatus, PaymentProvider } from '@prisma/client';
import {
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { InstructorEntitlementsService } from '../platform-services/instructor-entitlements.service';
import { PlatformServicesService } from '../platform-services/platform-services.service';
import { PaymentOrderExpirationService } from './payment-order-expiration.service';
import { PaymentProviderConfig } from './payment-provider.config';
import { PaymentProviderRegistry } from './providers/payment-provider.registry';
import { BogPaymentsClient } from './bog/bog-payments.client';
import { PaymentsService } from './payments.service';

const mockBogClient = {
  isConfigured: () => false,
  getReceipt: jest.fn(),
};
import { SubscriptionService } from './subscription.service';

describe('PaymentsService.fulfillPaidOrder', () => {
  let service: PaymentsService;
  let grantFromPayment: jest.Mock;
  let upsertFromPaidOrder: jest.Mock;
  let mockPlatformServices: { getById: jest.Mock };
  let txMocks: {
    executeRaw: jest.Mock;
    paymentOrderFindUnique: jest.Mock;
    paymentOrderUpdate: jest.Mock;
    userUpdateMany: jest.Mock;
  };

  const orderId = 'order-abc';
  const orderRow = {
    id: orderId,
    instructorId: 'instr-1',
    serviceId: 'svc-1',
    amountGel: 100,
    purchasedServiceName: 'Featured',
    purchasedServiceSlug: 'featured_placement',
    purchasedPriceGel: 100,
    purchasedDurationDays: 30,
    status: PaymentOrderStatus.AWAITING_PAYMENT,
    expiresAt: new Date('2099-01-01T00:00:00.000Z'),
    paidAt: null,
    fulfilledAt: null,
    entitlementId: null,
    bogPaymentStatus: null,
    callbackPayload: null,
    paymentProvider: PaymentProvider.BOG,
  };

  beforeEach(async () => {
    grantFromPayment = jest.fn().mockResolvedValue({ id: 'ent-1' });
    upsertFromPaidOrder = jest.fn().mockResolvedValue(undefined);
    mockPlatformServices = {
      getById: jest.fn().mockResolvedValue({ id: 'svc-1', durationDays: 60 }),
    };

    txMocks = {
      executeRaw: jest.fn(),
      paymentOrderFindUnique: jest.fn().mockResolvedValue(orderRow),
      paymentOrderUpdate: jest.fn(),
      userUpdateMany: jest.fn().mockResolvedValue({ count: 1 }),
    };

    const tx = {
      $executeRaw: txMocks.executeRaw,
      paymentOrder: {
        findUnique: txMocks.paymentOrderFindUnique,
        update: txMocks.paymentOrderUpdate,
      },
      user: {
        updateMany: txMocks.userUpdateMany,
      },
    };

    const mockPrisma = {
      $transaction: jest.fn((fn: (inner: typeof tx) => unknown) => fn(tx)),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentsService,
        { provide: PrismaService, useValue: mockPrisma },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => (key === 'NODE_ENV' ? 'test' : undefined)),
          },
        },
        { provide: PlatformServicesService, useValue: mockPlatformServices },
        {
          provide: InstructorEntitlementsService,
          useValue: { grantFromPayment },
        },
        {
          provide: PaymentProviderRegistry,
          useValue: {},
        },
        {
          provide: PaymentProviderConfig,
          useValue: {
            orderTtlMinutes: () => 15,
            isProduction: () => false,
          },
        },
        {
          provide: PaymentOrderExpirationService,
          useValue: { expireOrderIfDue: jest.fn() },
        },
        {
          provide: SubscriptionService,
          useValue: { upsertFromPaidOrder },
        },
        { provide: BogPaymentsClient, useValue: mockBogClient },
      ],
    }).compile();

    service = module.get(PaymentsService);
  });

  it('grants entitlement and marks order PAID once', async () => {
    await service.fulfillPaidOrder(orderId, {
      bogPaymentStatus: 'completed',
      callbackPayload: { ok: true },
    });

    expect(grantFromPayment).toHaveBeenCalledTimes(1);
    expect(upsertFromPaidOrder).toHaveBeenCalledWith(orderId);
    expect(txMocks.paymentOrderUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: PaymentOrderStatus.PAID,
          entitlementId: 'ent-1',
        }),
      }),
    );
    expect(txMocks.userUpdateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ id: 'instr-1', role: 'INSTRUCTOR' }),
        data: expect.objectContaining({
          accessStatus: 'ACTIVE',
          accessSource: 'PAYMENT',
        }),
      }),
    );
  });

  it('does not activate account for MOCK provider fulfillment', async () => {
    txMocks.paymentOrderFindUnique.mockResolvedValue({
      ...orderRow,
      paymentProvider: PaymentProvider.MOCK,
    });

    await service.fulfillPaidOrder(orderId, { bogPaymentStatus: 'completed' });

    expect(grantFromPayment).toHaveBeenCalledTimes(1);
    expect(txMocks.userUpdateMany).not.toHaveBeenCalled();
  });

  it('does not upsert subscription on callback replay when entitlement exists', async () => {
    txMocks.paymentOrderFindUnique.mockResolvedValue({
      ...orderRow,
      status: PaymentOrderStatus.PAID,
      entitlementId: 'ent-existing',
      paidAt: new Date('2026-01-01T00:00:00.000Z'),
      fulfilledAt: new Date('2026-01-01T00:00:00.000Z'),
      invoiceNumber: 'INV-1',
    });

    await service.fulfillPaidOrder(orderId, {
      bogPaymentStatus: 'completed',
      callbackPayload: { replay: true },
    });

    expect(grantFromPayment).not.toHaveBeenCalled();
    expect(upsertFromPaidOrder).not.toHaveBeenCalled();
  });

  it('refuses fulfillment for expired order without late flag', async () => {
    txMocks.paymentOrderFindUnique.mockResolvedValue({
      ...orderRow,
      status: PaymentOrderStatus.EXPIRED,
    });

    await service.fulfillPaidOrder(orderId);

    expect(grantFromPayment).not.toHaveBeenCalled();
  });

  it('allows late BOG fulfillment on expired order', async () => {
    txMocks.paymentOrderFindUnique.mockResolvedValue({
      ...orderRow,
      status: PaymentOrderStatus.EXPIRED,
    });

    await service.fulfillPaidOrder(orderId, { allowLateFulfillment: true });

    expect(grantFromPayment).toHaveBeenCalledTimes(1);
  });

  it('duplicate fulfillment does not call grantFromPayment again', async () => {
    txMocks.paymentOrderFindUnique.mockResolvedValue({
      ...orderRow,
      status: PaymentOrderStatus.PAID,
      entitlementId: 'ent-existing',
      fulfilledAt: new Date(),
      paidAt: new Date(),
    });

    await service.fulfillPaidOrder(orderId, { bogPaymentStatus: 'completed' });

    expect(grantFromPayment).not.toHaveBeenCalled();
    expect(txMocks.userUpdateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ accessStatus: 'ACTIVE' }),
      }),
    );
  });
});

describe('PaymentsService.createCheckout', () => {
  let service: PaymentsService;
  let paymentOrderCreate: jest.Mock;
  let startCheckout: jest.Mock;

  beforeEach(async () => {
    paymentOrderCreate = jest.fn().mockImplementation(({ data }) => ({
      id: data.id,
      ...data,
    }));
    startCheckout = jest.fn().mockResolvedValue({
      redirectUrl: 'https://pay.example/redirect',
      status: PaymentOrderStatus.AWAITING_PAYMENT,
      bogOrderId: 'bog-1',
    });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentsService,
        {
          provide: PrismaService,
          useValue: {
            paymentOrder: {
              create: paymentOrderCreate,
              update: jest
                .fn()
                .mockImplementation(({ data }) => ({ id: 'o1', ...data })),
            },
          },
        },
        {
          provide: ConfigService,
          useValue: { get: jest.fn() },
        },
        {
          provide: PlatformServicesService,
          useValue: {
            getBySlug: jest.fn().mockResolvedValue({
              id: 'svc-1',
              slug: 'featured_placement',
              name: 'Featured',
              isActive: true,
              durationDays: 30,
            }),
          },
        },
        {
          provide: InstructorEntitlementsService,
          useValue: {
            resolveOffer: jest.fn().mockResolvedValue({
              finalPriceGel: 100,
              onFreePackage: false,
              purchaseBlockedReason: null,
            }),
          },
        },
        {
          provide: PaymentProviderRegistry,
          useValue: {
            resolveConfigured: () => ({
              prismaProvider: PaymentProvider.BOG,
              startCheckout,
            }),
          },
        },
        {
          provide: PaymentProviderConfig,
          useValue: {
            orderTtlMinutes: () => 15,
            subscriptionsEnabled: () => true,
            isProduction: () => false,
          },
        },
        {
          provide: PaymentOrderExpirationService,
          useValue: {},
        },
        {
          provide: SubscriptionService,
          useValue: { upsertFromPaidOrder: jest.fn().mockResolvedValue(undefined) },
        },
        { provide: BogPaymentsClient, useValue: mockBogClient },
      ],
    }).compile();

    service = module.get(PaymentsService);
  });

  it('persists purchase snapshot and expiresAt on checkout create', async () => {
    const before = Date.now();
    await service.createCheckout(
      {
        userId: 'instr-1',
        email: 'i@example.com',
        fullName: 'Instructor',
        role: 'INSTRUCTOR',
        accessStatus: 'ACTIVE',
        accessSource: 'ADMIN',
      },
      'featured_placement',
    );

    expect(paymentOrderCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          amountGel: 100,
          purchasedPriceGel: 100,
          purchasedServiceName: 'Featured',
          purchasedDurationDays: 30,
          expiresAt: expect.any(Date),
        }),
      }),
    );

    const expiresAt = paymentOrderCreate.mock.calls[0][0].data.expiresAt as Date;
    expect(expiresAt.getTime() - before).toBeGreaterThanOrEqual(14 * 60 * 1000);
    expect(startCheckout).toHaveBeenCalled();
  });
});

describe('PaymentsService.completeMockPayment', () => {
  let service: PaymentsService;
  let grantFromPayment: jest.Mock;
  let prismaMocks: {
    findUnique: jest.Mock;
    update: jest.Mock;
    updateMany: jest.Mock;
    transaction: jest.Mock;
  };

  const instructor = {
    userId: 'instr-1',
    email: 'i@b.c',
    fullName: 'I',
    role: 'INSTRUCTOR' as const,
    accessStatus: 'ACTIVE' as const,
    accessSource: 'ADMIN' as const,
  };

  const baseOrder = {
    id: 'order-mock',
    instructorId: 'instr-1',
    paymentProvider: PaymentProvider.MOCK,
    mockCompletionSecret: 'token-123',
    status: PaymentOrderStatus.AWAITING_PAYMENT,
    expiresAt: new Date('2099-01-01T00:00:00.000Z'),
    entitlementId: null,
    purchasedServiceSlug: 'featured_placement',
    purchasedServiceName: 'Featured',
    amountGel: 100,
  };

  beforeEach(async () => {
    grantFromPayment = jest.fn().mockResolvedValue({ id: 'ent-1' });
    prismaMocks = {
      findUnique: jest.fn().mockResolvedValue(baseOrder),
      update: jest.fn(),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      transaction: jest.fn(),
    };

    const tx = {
      $executeRaw: jest.fn(),
      paymentOrder: {
        findUnique: jest.fn().mockResolvedValue({
          ...baseOrder,
          purchasedPriceGel: 100,
          purchasedDurationDays: 30,
          serviceId: 'svc-1',
        }),
        update: jest.fn(),
      },
    };

    prismaMocks.transaction.mockImplementation(
      (fn: (inner: typeof tx) => unknown) => fn(tx),
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentsService,
        {
          provide: PrismaService,
          useValue: {
            paymentOrder: {
              findUnique: prismaMocks.findUnique,
              update: prismaMocks.update,
              updateMany: prismaMocks.updateMany,
            },
            $transaction: prismaMocks.transaction,
          },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => (key === 'NODE_ENV' ? 'test' : undefined)),
          },
        },
        { provide: PlatformServicesService, useValue: { getById: jest.fn() } },
        {
          provide: InstructorEntitlementsService,
          useValue: { grantFromPayment },
        },
        { provide: PaymentProviderRegistry, useValue: {} },
        {
          provide: PaymentProviderConfig,
          useValue: {
            canUserAccessMockPayment: () => true,
            orderTtlMinutes: () => 15,
            isProduction: () => false,
          },
        },
        {
          provide: PaymentOrderExpirationService,
          useValue: { expireOrderIfDue: jest.fn() },
        },
        {
          provide: SubscriptionService,
          useValue: { upsertFromPaidOrder: jest.fn().mockResolvedValue(undefined) },
        },
        { provide: BogPaymentsClient, useValue: mockBogClient },
      ],
    }).compile();

    service = module.get(PaymentsService);
  });

  it('fulfills on successful mock payment', async () => {
    const result = await service.completeMockPayment('order-mock', instructor, {
      outcome: 'success',
      mockCheckoutToken: 'token-123',
    });

    expect(result.status).toBe(PaymentOrderStatus.PAID);
    expect(prismaMocks.transaction).toHaveBeenCalled();
  });

  it('rejects wrong mock token', async () => {
    await expect(
      service.completeMockPayment('order-mock', instructor, {
        outcome: 'success',
        mockCheckoutToken: 'wrong',
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects another user completing the order', async () => {
    await expect(
      service.completeMockPayment('order-mock', {
        ...instructor,
        userId: 'other',
      }, {
        outcome: 'success',
        mockCheckoutToken: 'token-123',
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects admin completing another instructors mock order', async () => {
    await expect(
      service.completeMockPayment(
        'order-mock',
        {
          ...instructor,
          userId: 'admin-1',
          role: 'ADMIN',
        },
        {
          outcome: 'success',
          mockCheckoutToken: 'token-123',
        },
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects success on cancelled mock order', async () => {
    prismaMocks.findUnique.mockResolvedValue({
      ...baseOrder,
      status: PaymentOrderStatus.CANCELLED,
    });

    await expect(
      service.completeMockPayment('order-mock', instructor, {
        outcome: 'success',
        mockCheckoutToken: 'token-123',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('does not grant on mock failure', async () => {
    const result = await service.completeMockPayment('order-mock', instructor, {
      outcome: 'failure',
      mockCheckoutToken: 'token-123',
    });

    expect(result.status).toBe(PaymentOrderStatus.FAILED);
    expect(prismaMocks.transaction).not.toHaveBeenCalled();
    expect(grantFromPayment).not.toHaveBeenCalled();
  });

  it('rejects expired mock order', async () => {
    prismaMocks.findUnique.mockResolvedValue({
      ...baseOrder,
      expiresAt: new Date('2020-01-01T00:00:00.000Z'),
    });

    await expect(
      service.completeMockPayment('order-mock', instructor, {
        outcome: 'success',
        mockCheckoutToken: 'token-123',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('is idempotent when already paid', async () => {
    prismaMocks.findUnique.mockResolvedValue({
      ...baseOrder,
      status: PaymentOrderStatus.PAID,
      entitlementId: 'ent-1',
    });

    const result = await service.completeMockPayment('order-mock', instructor, {
      outcome: 'success',
      mockCheckoutToken: 'token-123',
    });

    expect(result.status).toBe(PaymentOrderStatus.PAID);
    expect(prismaMocks.transaction).not.toHaveBeenCalled();
  });
});