import { timingSafeEqual } from 'crypto';

/** Fields that must not be returned from instructor-facing payment APIs. */
const SENSITIVE_ORDER_KEYS = [
  'mockCompletionSecret',
  'callbackPayload',
  'idempotencyKey',
] as const;

export function sanitizePaymentOrderForClient<T extends Record<string, unknown>>(
  order: T,
): Omit<T, (typeof SENSITIVE_ORDER_KEYS)[number]> {
  const copy = { ...order };
  for (const key of SENSITIVE_ORDER_KEYS) {
    delete copy[key];
  }
  return copy;
}

export function mockCheckoutTokensEqual(
  expected: string,
  provided: string,
): boolean {
  const left = Buffer.from(expected);
  const right = Buffer.from(provided);
  if (left.length !== right.length) {
    return false;
  }
  return timingSafeEqual(left, right);
}