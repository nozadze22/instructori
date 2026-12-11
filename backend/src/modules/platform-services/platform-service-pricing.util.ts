/**
 * Resolves list vs checkout price from an optional percent-off discount.
 * Example: priceGel 100 + discountPercent 20 → finalPriceGel 80.
 */
export function resolveCatalogPricing(service: {
  priceGel: number;
  discountPercent?: number | null;
}): {
  catalogPriceGel: number;
  finalPriceGel: number;
  hasSale: boolean;
  discountPercent: number | null;
} {
  const catalogPriceGel = service.priceGel;
  const percent = service.discountPercent;
  if (
    typeof percent === 'number' &&
    Number.isInteger(percent) &&
    percent >= 1 &&
    percent <= 99
  ) {
    const finalPriceGel = Math.round((catalogPriceGel * (100 - percent)) / 100);
    if (finalPriceGel < catalogPriceGel) {
      return {
        catalogPriceGel,
        finalPriceGel,
        hasSale: true,
        discountPercent: percent,
      };
    }
  }
  return {
    catalogPriceGel,
    finalPriceGel: catalogPriceGel,
    hasSale: false,
    discountPercent: null,
  };
}
