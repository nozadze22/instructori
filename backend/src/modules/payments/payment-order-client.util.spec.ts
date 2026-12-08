import {
  mockCheckoutTokensEqual,
  sanitizePaymentOrderForClient,
} from './payment-order-client.util';

describe('payment-order-client.util', () => {
  it('removes sensitive payment fields from client payloads', () => {
    const sanitized = sanitizePaymentOrderForClient({
      id: 'o1',
      amountGel: 100,
      mockCompletionSecret: 'secret-uuid',
      callbackPayload: { raw: true },
      idempotencyKey: 'idem-1',
    });

    expect(sanitized).toEqual({ id: 'o1', amountGel: 100 });
    expect('mockCompletionSecret' in sanitized).toBe(false);
  });

  it('compares mock tokens in constant time when lengths match', () => {
    expect(mockCheckoutTokensEqual('abc', 'abc')).toBe(true);
    expect(mockCheckoutTokensEqual('abc', 'abd')).toBe(false);
    expect(mockCheckoutTokensEqual('abc', 'abcd')).toBe(false);
  });
});