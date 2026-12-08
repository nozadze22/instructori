import { PaymentOrderStatus } from '@prisma/client';

export const DEFAULT_PAYMENT_ORDER_TTL_MINUTES = 15;

export function computeOrderExpiresAt(
  createdAt: Date,
  ttlMinutes: number = DEFAULT_PAYMENT_ORDER_TTL_MINUTES,
): Date {
  return new Date(createdAt.getTime() + ttlMinutes * 60 * 1000);
}

export function isOrderOpenForPayment(status: PaymentOrderStatus): boolean {
  return (
    status === PaymentOrderStatus.PENDING ||
    status === PaymentOrderStatus.AWAITING_PAYMENT
  );
}

export function isOrderExpiredByTime(
  expiresAt: Date | null | undefined,
  at: Date = new Date(),
): boolean {
  return expiresAt != null && expiresAt.getTime() <= at.getTime();
}

export function canExpireOrderStatus(status: PaymentOrderStatus): boolean {
  return isOrderOpenForPayment(status);
}

export function shouldIgnoreFailureCallback(
  status: PaymentOrderStatus,
  hasEntitlement: boolean,
): boolean {
  if (hasEntitlement || status === PaymentOrderStatus.PAID) {
    return true;
  }
  if (status === PaymentOrderStatus.EXPIRED) {
    return true;
  }
  return false;
}