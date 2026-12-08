import {
  buildCheckoutPurchaseSnapshot,
  isLegacyOrderWithoutSnapshot,
  paymentOrderHistoryView,
  resolveFulfillmentDurationDays,
} from './payment-order-snapshot.util';

describe('payment-order-snapshot.util', () => {
  it('builds snapshot at checkout', () => {
    const snapshot = buildCheckoutPurchaseSnapshot({
      serviceName: 'Featured',
      serviceSlug: 'featured_placement',
      priceGel: 100,
      durationDays: 30,
    });

    expect(snapshot).toEqual({
      purchasedServiceName: 'Featured',
      purchasedServiceSlug: 'featured_placement',
      purchasedPriceGel: 100,
      purchasedDurationDays: 30,
      amountGel: 100,
    });
  });

  it('keeps order price when catalog price changes', () => {
    const order = {
      amountGel: 100,
      purchasedServiceName: 'Featured',
      purchasedServiceSlug: 'featured_placement',
      purchasedPriceGel: 100,
      purchasedDurationDays: 30,
    };

    const history = paymentOrderHistoryView({
      ...order,
      service: {
        name: 'Renamed',
        slug: 'featured_placement',
        durationDays: 60,
      },
    });

    expect(history.priceGel).toBe(100);
    expect(history.durationDays).toBe(30);
    expect(history.serviceName).toBe('Featured');
  });

  it('uses snapshot duration for fulfillment, not catalog', () => {
    const order = {
      amountGel: 100,
      purchasedServiceName: 'Featured',
      purchasedServiceSlug: 'featured_placement',
      purchasedPriceGel: 100,
      purchasedDurationDays: 30,
    };

    expect(resolveFulfillmentDurationDays(order, 60)).toBe(30);
  });

  it('history keeps snapshot name when catalog name changes', () => {
    const history = paymentOrderHistoryView({
      amountGel: 80,
      purchasedServiceName: 'Old marketing name',
      purchasedServiceSlug: 'featured_placement',
      purchasedPriceGel: 80,
      purchasedDurationDays: 30,
      service: { name: 'New catalog name', slug: 'featured_placement', durationDays: 30 },
    });

    expect(history.serviceName).toBe('Old marketing name');
  });

  it('legacy order without snapshot falls back to catalog duration', () => {
    const legacy = {
      amountGel: 100,
      purchasedServiceName: null,
      purchasedServiceSlug: null,
      purchasedPriceGel: null,
      purchasedDurationDays: null,
    };

    expect(isLegacyOrderWithoutSnapshot(legacy)).toBe(true);
    expect(resolveFulfillmentDurationDays(legacy, 30)).toBe(30);
  });

  it('legacy history falls back to catalog service fields', () => {
    const history = paymentOrderHistoryView({
      amountGel: 100,
      purchasedServiceName: null,
      purchasedServiceSlug: null,
      purchasedPriceGel: null,
      purchasedDurationDays: null,
      service: { name: 'Catalog name', slug: 'featured_placement', durationDays: 30 },
    });

    expect(history).toEqual({
      serviceName: 'Catalog name',
      serviceSlug: 'featured_placement',
      priceGel: 100,
      durationDays: 30,
    });
  });
});