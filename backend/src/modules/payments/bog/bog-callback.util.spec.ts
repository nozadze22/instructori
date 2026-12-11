import { parseBogPaymentCallback, parseBogReceipt } from './bog-callback.util';

describe('parseBogPaymentCallback', () => {
  it('treats documented BOG order_status.key completed as paid', () => {
    const parsed = parseBogPaymentCallback({
      event: 'order_payment',
      body: {
        order_id: 'bog-1',
        external_order_id: 'order-1',
        order_status: { key: 'completed', value: 'შესრულებული' },
      },
    });

    expect(parsed).toEqual({
      bogOrderId: 'bog-1',
      externalOrderId: 'order-1',
      paymentStatus: 'completed',
      isPaid: true,
    });
  });

  it('treats order_status.key rejected as not paid', () => {
    const parsed = parseBogPaymentCallback({
      body: {
        order_id: 'bog-2',
        external_order_id: 'order-2',
        order_status: { key: 'rejected', value: 'უარყოფილი' },
      },
    });

    expect(parsed.isPaid).toBe(false);
    expect(parsed.paymentStatus).toBe('rejected');
  });

  it('still accepts flat string order_status for legacy/tests', () => {
    const parsed = parseBogPaymentCallback({
      external_order_id: 'order-3',
      order_status: 'completed',
    });

    expect(parsed.isPaid).toBe(true);
    expect(parsed.paymentStatus).toBe('completed');
  });

  it('parses receipt API payload', () => {
    const parsed = parseBogReceipt({
      order_id: 'bog-r1',
      order_status: { key: 'completed', value: 'done' },
    });
    expect(parsed.isPaid).toBe(true);
    expect(parsed.bogOrderId).toBe('bog-r1');
  });
});
