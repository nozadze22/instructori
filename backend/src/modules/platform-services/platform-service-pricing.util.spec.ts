import { resolveCatalogPricing } from './platform-service-pricing.util';

describe('resolveCatalogPricing', () => {
  it('uses list price when discount is absent', () => {
    expect(
      resolveCatalogPricing({ priceGel: 100, discountPercent: null }),
    ).toEqual({
      catalogPriceGel: 100,
      finalPriceGel: 100,
      hasSale: false,
      discountPercent: null,
    });
  });

  it('applies 50% and 20% off', () => {
    expect(
      resolveCatalogPricing({ priceGel: 100, discountPercent: 50 }),
    ).toEqual({
      catalogPriceGel: 100,
      finalPriceGel: 50,
      hasSale: true,
      discountPercent: 50,
    });
    expect(
      resolveCatalogPricing({ priceGel: 100, discountPercent: 20 }),
    ).toEqual({
      catalogPriceGel: 100,
      finalPriceGel: 80,
      hasSale: true,
      discountPercent: 20,
    });
  });

  it('ignores out-of-range percents', () => {
    expect(
      resolveCatalogPricing({ priceGel: 100, discountPercent: 0 }),
    ).toMatchObject({ finalPriceGel: 100, hasSale: false });
    expect(
      resolveCatalogPricing({ priceGel: 100, discountPercent: 100 }),
    ).toMatchObject({ finalPriceGel: 100, hasSale: false });
  });
});
