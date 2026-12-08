export type PaymentOrderSnapshotSource = {
  amountGel: number;
  purchasedServiceName: string | null;
  purchasedServiceSlug: string | null;
  purchasedPriceGel: number | null;
  purchasedDurationDays: number | null;
};

export function buildCheckoutPurchaseSnapshot(input: {
  serviceName: string;
  serviceSlug: string;
  priceGel: number;
  durationDays: number | null;
}): {
  purchasedServiceName: string;
  purchasedServiceSlug: string;
  purchasedPriceGel: number;
  purchasedDurationDays: number | null;
  amountGel: number;
} {
  return {
    purchasedServiceName: input.serviceName,
    purchasedServiceSlug: input.serviceSlug,
    purchasedPriceGel: input.priceGel,
    purchasedDurationDays: input.durationDays,
    amountGel: input.priceGel,
  };
}

export function isLegacyOrderWithoutSnapshot(
  order: PaymentOrderSnapshotSource,
): boolean {
  return (
    order.purchasedServiceName == null &&
    order.purchasedServiceSlug == null &&
    order.purchasedPriceGel == null &&
    order.purchasedDurationDays == null
  );
}

/**
 * Legacy orders omit all snapshot columns; fulfillment falls back to current
 * catalog duration. New orders always set name/slug/price at checkout;
 * `purchasedDurationDays` may be null when the service is not time-limited.
 */
export function resolveFulfillmentDurationDays(
  order: PaymentOrderSnapshotSource,
  catalogDurationDays: number | null,
): number | null {
  if (isLegacyOrderWithoutSnapshot(order)) {
    return catalogDurationDays;
  }
  return order.purchasedDurationDays;
}

export type PaymentOrderHistoryView = {
  serviceName: string;
  serviceSlug: string;
  priceGel: number;
  durationDays: number | null;
};

/** Prefer immutable snapshot; fall back to live catalog relation for legacy orders. */
export function paymentOrderHistoryView(
  order: PaymentOrderSnapshotSource & {
    service?: {
      name: string;
      slug: string;
      durationDays: number | null;
    } | null;
  },
): PaymentOrderHistoryView {
  return {
    serviceName:
      order.purchasedServiceName ?? order.service?.name ?? 'Unknown service',
    serviceSlug:
      order.purchasedServiceSlug ?? order.service?.slug ?? 'unknown',
    priceGel: order.purchasedPriceGel ?? order.amountGel,
    durationDays:
      order.purchasedDurationDays ?? order.service?.durationDays ?? null,
  };
}