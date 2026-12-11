import { ConfigService } from '@nestjs/config';
import { BogPaymentsClient } from './bog-payments.client';

describe('BogPaymentsClient registration and subscribe', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  function clientWithToken(): BogPaymentsClient {
    const config = {
      get: jest.fn((key: string) => {
        if (key === 'BOG_CLIENT_ID') return 'id';
        if (key === 'BOG_CLIENT_SECRET') return 'secret';
        return undefined;
      }),
    } as unknown as ConfigService;
    return new BogPaymentsClient(config);
  }

  it('registers automatic cards via /subscriptions', async () => {
    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        text: async () =>
          JSON.stringify({ access_token: 'tok', expires_in: 300 }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 202,
        text: async () => '',
      });
    global.fetch = fetchMock;

    const bog = clientWithToken();
    const ok = await bog.registerCardForRecurring('parent-order-1');

    expect(ok).toBe(true);
    const registerCall = fetchMock.mock.calls[1];
    expect(registerCall[0]).toBe(
      'https://api.bog.ge/payments/v1/orders/parent-order-1/subscriptions',
    );
    expect(registerCall[1].method).toBe('PUT');
  });

  it('sends Idempotency-Key on subscribeCharge', async () => {
    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        text: async () =>
          JSON.stringify({ access_token: 'tok', expires_in: 300 }),
      })
      .mockResolvedValueOnce({
        ok: true,
        text: async () => JSON.stringify({ id: 'child-order-1' }),
      });
    global.fetch = fetchMock;

    const bog = clientWithToken();
    const result = await bog.subscribeCharge({
      parentBogOrderId: 'parent-1',
      externalOrderId: 'ext-1',
      callbackUrl: 'https://api.example/cb',
      idempotencyKey: 'renewal:sub:2026-01-01T00:00:00.000Z',
    });

    expect(result.bogOrderId).toBe('child-order-1');
    const subscribeCall = fetchMock.mock.calls[1];
    expect(subscribeCall[0]).toContain('/subscribe');
    expect(subscribeCall[1].headers['Idempotency-Key']).toBe(
      'renewal:sub:2026-01-01T00:00:00.000Z',
    );
  });
});
