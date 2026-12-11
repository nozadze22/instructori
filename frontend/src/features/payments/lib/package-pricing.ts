/** Matches backend `resolveCatalogPricing` percent-off math. */
export function priceAfterDiscount(
  priceGel: number,
  discountPercent: number | null | undefined,
): number {
  if (
    typeof discountPercent !== "number" ||
    !Number.isInteger(discountPercent) ||
    discountPercent < 1 ||
    discountPercent > 99
  ) {
    return priceGel;
  }
  return Math.round((priceGel * (100 - discountPercent)) / 100);
}

export function hasPackageDiscount(
  priceGel: number,
  discountPercent: number | null | undefined,
): boolean {
  return priceAfterDiscount(priceGel, discountPercent) < priceGel;
}
