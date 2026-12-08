import { PaymentOrderStatus } from '@prisma/client';
import { PaymentOrderExpirationService } from './payment-order-expiration.service';

describe('PaymentOrderExpirationService', () => {
  const at = new Date('2025-12-08T13:00:00.000Z');

  it('expires pending orders past expiresAt', async () => {
    const paymentOrderUpdate = jest.fn();
    const tx = {
      $executeRaw: jest.fn(),
      paymentOrder: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'o1',
          status: PaymentOrderStatus.PENDING,
          expiresAt: new Date('2025-12-08T12:00:00.000Z'),
          entitlementId: null,
          failureReason: null,
        }),
        update: paymentOrderUpdate,
      },
    };
    const prisma = {
      paymentOrder: { findMany: jest.fn() },
      $transaction: jest.fn((fn: (inner: typeof tx) => unknown) => fn(tx)),
    };

    const service = new PaymentOrderExpirationService(prisma as never);
    const expired = await service.expireOrderIfDue('o1', at);

    expect(expired).toBe(true);
    expect(paymentOrderUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: PaymentOrderStatus.EXPIRED }),
      }),
    );
  });

  it('does not expire paid orders', async () => {
    const paymentOrderUpdate = jest.fn();
    const tx = {
      $executeRaw: jest.fn(),
      paymentOrder: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'o1',
          status: PaymentOrderStatus.PAID,
          expiresAt: new Date('2025-12-08T12:00:00.000Z'),
          entitlementId: 'ent-1',
        }),
        update: paymentOrderUpdate,
      },
    };
    const prisma = {
      $transaction: jest.fn((fn: (inner: typeof tx) => unknown) => fn(tx)),
    };

    const service = new PaymentOrderExpirationService(prisma as never);
    expect(await service.expireOrderIfDue('o1', at)).toBe(false);
    expect(paymentOrderUpdate).not.toHaveBeenCalled();
  });

  it('does not expire legacy orders with null expiresAt', async () => {
    const findMany = jest.fn().mockResolvedValue([]);
    const prisma = {
      paymentOrder: { findMany },
      $transaction: jest.fn(),
    };
    const service = new PaymentOrderExpirationService(prisma as never);
    await service.expireDueOrders(at);
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          expiresAt: { lte: at, not: null },
        }),
      }),
    );
  });

  it('repeated expiration is safe when already expired', async () => {
    const paymentOrderUpdate = jest.fn();
    const tx = {
      $executeRaw: jest.fn(),
      paymentOrder: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'o1',
          status: PaymentOrderStatus.EXPIRED,
          expiresAt: new Date('2025-12-08T12:00:00.000Z'),
          entitlementId: null,
        }),
        update: paymentOrderUpdate,
      },
    };
    const prisma = {
      $transaction: jest.fn((fn: (inner: typeof tx) => unknown) => fn(tx)),
    };

    const service = new PaymentOrderExpirationService(prisma as never);
    expect(await service.expireOrderIfDue('o1', at)).toBe(false);
  });
});