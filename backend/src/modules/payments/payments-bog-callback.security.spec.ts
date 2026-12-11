import { ForbiddenException } from '@nestjs/common';
import { PaymentOrderStatus, PaymentProvider } from '@prisma/client';
import { generateKeyPairSync } from 'crypto';
import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { InstructorEntitlementsService } from '../platform-services/instructor-entitlements.service';
import { PlatformServicesService } from '../platform-services/platform-services.service';
import { PaymentOrderExpirationService } from './payment-order-expiration.service';
import { PaymentProviderConfig } from './payment-provider.config';
import { PaymentProviderRegistry } from './providers/payment-provider.registry';
import { PaymentsService } from './payments.service';
import { SubscriptionService } from './subscription.service';

describe('PaymentsService BOG callback security', () => {
  let service: PaymentsService;
  let fulfillPaidOrder: jest.SpyInstance;
  let updateMany: jest.Mock;
  let findUnique: jest.Mock;

  beforeEach(async () => {
    updateMany = jest.fn().mockResolvedValue({ count: 1 });
    findUnique = jest.fn();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentsService,
        {
          provide: PrismaService,
          useValue: {
            paymentOrder: { findUnique, updateMany },
          },
        },
        { provide: ConfigService, useValue: { get: jest.fn() } },
        { provide: PlatformServicesService, useValue: {} },
        { provide: InstructorEntitlementsService, useValue: {} },
        { provide: PaymentProviderRegistry, useValue: {} },
        {
          provide: PaymentProviderConfig,
          useValue: {
            bogCallbackPublicKey: () => undefined,
            orderTtlMinutes: () => 15,
            isProduction: () => false,
          },
        },
        { provide: PaymentOrderExpirationService, useValue: {} },
        {
          provide: SubscriptionService,
          useValue: { upsertFromPaidOrder: jest.fn().mockResolvedValue(undefined) },
        },
      ],
    }).compile();

    service = module.get(PaymentsService);
    fulfillPaidOrder = jest
      .spyOn(service, 'fulfillPaidOrder')
      .mockResolvedValue(undefined);
  });

  it('does not fulfill mock orders from BOG paid callbacks', async () => {
    findUnique.mockResolvedValue({
      id: 'order-mock',
      paymentProvider: PaymentProvider.MOCK,
      status: PaymentOrderStatus.AWAITING_PAYMENT,
      entitlementId: null,
    });

    const body = Buffer.from(
      JSON.stringify({
        external_order_id: 'order-mock',
        order_status: 'completed',
      }),
    );

    await service.handleBogCallback(body, undefined);

    expect(fulfillPaidOrder).not.toHaveBeenCalled();
  });

  it('does not downgrade paid orders on failure callbacks', async () => {
    findUnique.mockResolvedValue({
      id: 'order-1',
      paymentProvider: PaymentProvider.BOG,
      status: PaymentOrderStatus.PAID,
      entitlementId: 'ent-1',
    });

    const body = Buffer.from(
      JSON.stringify({
        external_order_id: 'order-1',
        order_status: 'failed',
      }),
    );

    await service.handleBogCallback(body, undefined);

    expect(updateMany).not.toHaveBeenCalled();
    expect(fulfillPaidOrder).not.toHaveBeenCalled();
  });

  it('rejects callbacks with invalid signature when a public key is configured', async () => {
    const { publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
    const publicKeyPem = publicKey.export({ type: 'spki', format: 'pem' }) as string;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentsService,
        {
          provide: PrismaService,
          useValue: { paymentOrder: { findUnique, updateMany } },
        },
        { provide: ConfigService, useValue: { get: jest.fn() } },
        { provide: PlatformServicesService, useValue: {} },
        { provide: InstructorEntitlementsService, useValue: {} },
        { provide: PaymentProviderRegistry, useValue: {} },
        {
          provide: PaymentProviderConfig,
          useValue: {
            bogCallbackPublicKey: () => publicKeyPem,
            isProduction: () => false,
          },
        },
        { provide: PaymentOrderExpirationService, useValue: {} },
        {
          provide: SubscriptionService,
          useValue: { upsertFromPaidOrder: jest.fn().mockResolvedValue(undefined) },
        },
      ],
    }).compile();

    const secured = module.get(PaymentsService);
    const fulfill = jest
      .spyOn(secured, 'fulfillPaidOrder')
      .mockResolvedValue(undefined);

    const body = Buffer.from(
      JSON.stringify({
        external_order_id: 'order-bog',
        order_status: 'completed',
      }),
    );

    await expect(
      secured.handleBogCallback(body, Buffer.from('not-valid').toString('base64')),
    ).rejects.toBeInstanceOf(ForbiddenException);

    expect(findUnique).not.toHaveBeenCalled();
    expect(fulfill).not.toHaveBeenCalled();
  });
});