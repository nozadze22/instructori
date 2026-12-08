import { PaymentOrderStatus } from '@prisma/client';
import {
  computeOrderExpiresAt,
  DEFAULT_PAYMENT_ORDER_TTL_MINUTES,
  isOrderExpiredByTime,
  shouldIgnoreFailureCallback,
} from './payment-order-lifecycle.util';

describe('payment-order-lifecycle.util', () => {
  it('expires exactly 15 minutes after creation by default', () => {
    const createdAt = new Date('2025-12-08T12:00:00.000Z');
    const expiresAt = computeOrderExpiresAt(createdAt);
    expect(expiresAt.getTime() - createdAt.getTime()).toBe(
      DEFAULT_PAYMENT_ORDER_TTL_MINUTES * 60 * 1000,
    );
  });

  it('detects expired orders by time', () => {
    const expiresAt = new Date('2025-12-08T12:15:00.000Z');
    expect(
      isOrderExpiredByTime(expiresAt, new Date('2025-12-08T12:15:01.000Z')),
    ).toBe(true);
    expect(
      isOrderExpiredByTime(expiresAt, new Date('2025-12-08T12:14:59.000Z')),
    ).toBe(false);
  });

  it('ignores failure callbacks for paid or expired orders', () => {
    expect(
      shouldIgnoreFailureCallback(PaymentOrderStatus.PAID, true),
    ).toBe(true);
    expect(
      shouldIgnoreFailureCallback(PaymentOrderStatus.EXPIRED, false),
    ).toBe(true);
    expect(
      shouldIgnoreFailureCallback(PaymentOrderStatus.AWAITING_PAYMENT, false),
    ).toBe(false);
  });
});