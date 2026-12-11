import { ConfigService } from '@nestjs/config';
import {
  InstructorSubscriptionStatus,
  PaymentOrderKind,
  PaymentOrderStatus,
  PaymentProvider,
} from '@prisma/client';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../prisma/prisma.service';
import { BogPaymentsClient } from './bog/bog-payments.client';
import { PaymentProviderConfig } from './payment-provider.config';
import { PaymentsService } from './payments.service';
import { PaymentProviderRegistry } from './providers/payment-provider.registry';
import { SubscriptionService } from './subscription.service';

describe('SubscriptionService.chargeSubscription', () => {
  let service: SubscriptionService;
  let prisma: {
    instructorSubscription: {
      findUnique: jest.Mock;
      updateMany: jest.Mock;
    };
    paymentOrder: {
      findFirst: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
    };
  };
  let bog: { subscribeCharge: jest.Mock };

  const nextChargeAt = new Date('2026-01-01T00:00:00.000Z');
  const subRow = {
    id: 'sub-1',
    instructorId: 'instr-1',
    serviceId: 'svc-1',
    status: InstructorSubscriptionStatus.ACTIVE,
    cancelAtPeriodEnd: false,
    nextChargeAt,
    lastChargeAttemptAt: null,
    renewPriceGel: 50,
    bogParentOrderId: 'bog-parent-1',
    service: {
      name: 'Package',
      slug: 'package',
      durationDays: 30,
    },
    paymentMethod: null,
  };

  beforeEach(async () => {
    prisma = {
      instructorSubscription: {
        findUnique: jest.fn().mockResolvedValue(subRow),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      paymentOrder: {
        findFirst: jest.fn().mockResolvedValue(null),
        findUnique: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockResolvedValue({
          id: 'order-renew-1',
          status: PaymentOrderStatus.AWAITING_PAYMENT,
        }),
        update: jest.fn().mockResolvedValue({}),
      },
    };
    bog = {
      subscribeCharge: jest.fn().mockResolvedValue({ bogOrderId: 'bog-child-1' }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SubscriptionService,
        { provide: PrismaService, useValue: prisma },
        { provide: BogPaymentsClient, useValue: bog },
        {
          provide: PaymentProviderConfig,
          useValue: { subscriptionsEnabled: () => true, orderTtlMinutes: () => 15 },
        },
        {
          provide: PaymentsService,
          useValue: { fulfillPaidOrder: jest.fn() },
        },
        {
          provide: ConfigService,
          useValue: { get: jest.fn(() => 'https://api.example') },
        },
        { provide: PaymentProviderRegistry, useValue: {} },
      ],
    }).compile();

    service = module.get(SubscriptionService);
  });

  it('claims due sub, creates stable idempotency key, and sends BOG Idempotency-Key', async () => {
    const submitted = await service.chargeSubscription('sub-1');

    expect(submitted).toBe(true);
    expect(prisma.instructorSubscription.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: 'sub-1',
          nextChargeAt,
        }),
        data: expect.objectContaining({
          nextChargeAt: expect.any(Date),
        }),
      }),
    );
    expect(prisma.paymentOrder.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          kind: PaymentOrderKind.RENEWAL,
          idempotencyKey: `renewal:sub-1:${nextChargeAt.toISOString()}`,
        }),
      }),
    );
    expect(bog.subscribeCharge).toHaveBeenCalledWith(
      expect.objectContaining({
        idempotencyKey: `renewal:sub-1:${nextChargeAt.toISOString()}`,
        externalOrderId: 'order-renew-1',
      }),
    );
  });

  it('skips when an open renewal order already exists', async () => {
    prisma.paymentOrder.findFirst.mockResolvedValue({
      id: 'open-1',
      status: PaymentOrderStatus.AWAITING_PAYMENT,
    });

    const submitted = await service.chargeSubscription('sub-1');

    expect(submitted).toBe(false);
    expect(prisma.instructorSubscription.updateMany).not.toHaveBeenCalled();
    expect(bog.subscribeCharge).not.toHaveBeenCalled();
  });

  it('skips when claim loses the race', async () => {
    prisma.instructorSubscription.updateMany.mockResolvedValue({ count: 0 });

    const submitted = await service.chargeSubscription('sub-1');

    expect(submitted).toBe(false);
    expect(bog.subscribeCharge).not.toHaveBeenCalled();
  });
});

describe('SubscriptionService.upsertFromPaidOrder guards', () => {
  let service: SubscriptionService;
  let prisma: {
    paymentOrder: { findUnique: jest.Mock; update: jest.Mock };
    instructorSubscription: {
      findUnique: jest.Mock;
      findFirst: jest.Mock;
      update: jest.Mock;
      create: jest.Mock;
    };
    instructorPaymentMethod: { upsert: jest.Mock; updateMany: jest.Mock };
  };

  beforeEach(async () => {
    prisma = {
      paymentOrder: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      instructorSubscription: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        update: jest.fn(),
        create: jest.fn(),
      },
      instructorPaymentMethod: {
        upsert: jest.fn(),
        updateMany: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SubscriptionService,
        { provide: PrismaService, useValue: prisma },
        { provide: BogPaymentsClient, useValue: { deleteSavedCard: jest.fn() } },
        {
          provide: PaymentProviderConfig,
          useValue: { subscriptionsEnabled: () => true },
        },
        { provide: PaymentsService, useValue: {} },
        { provide: ConfigService, useValue: { get: jest.fn() } },
        { provide: PaymentProviderRegistry, useValue: {} },
      ],
    }).compile();

    service = module.get(SubscriptionService);
  });

  it('no-ops INITIAL when subscriptionId already linked', async () => {
    prisma.paymentOrder.findUnique.mockResolvedValue({
      id: 'o1',
      status: PaymentOrderStatus.PAID,
      kind: PaymentOrderKind.INITIAL,
      subscriptionId: 'sub-already',
      saveCardForSubscription: true,
      paymentProvider: PaymentProvider.BOG,
    });

    await service.upsertFromPaidOrder('o1');

    expect(prisma.instructorSubscription.findFirst).not.toHaveBeenCalled();
    expect(prisma.instructorSubscription.create).not.toHaveBeenCalled();
  });
});
