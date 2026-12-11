export const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function paymentEntitlementReason(paymentOrderId: string): string {
  return `payment:${paymentOrderId}`;
}

export type StackingEntitlementRow = {
  startsAt: Date;
  expiresAt: Date | null;
  revokedAt: Date | null;
};

/**
 * Paid renewals cannot be scheduled while any non-revoked entitlement has no
 * `expiresAt` (indefinite access). Admin indefinite grants are preserved; payment
 * fulfillment must fail explicitly rather than shortening or replacing them.
 */
export class IndefiniteEntitlementBlocksPaymentError extends Error {
  constructor() {
    super(
      'A non-revoked indefinite entitlement exists for this service; paid stacking is not allowed.',
    );
    this.name = 'IndefiniteEntitlementBlocksPaymentError';
  }
}

/**
 * Computes the next paid entitlement window after existing non-revoked periods.
 * Does not revoke or modify existing rows.
 */
export function computeStackedPaymentEntitlementPeriod(input: {
  confirmedAt: Date;
  durationDays: number | null;
  existing: StackingEntitlementRow[];
}): { startsAt: Date; expiresAt: Date | null } {
  const nonRevoked = input.existing.filter((row) => !row.revokedAt);

  if (nonRevoked.some((row) => row.expiresAt === null)) {
    throw new IndefiniteEntitlementBlocksPaymentError();
  }

  const latestEndMs = nonRevoked.reduce<number | null>((max, row) => {
    if (!row.expiresAt) return max;
    const ms = row.expiresAt.getTime();
    return max == null || ms > max ? ms : max;
  }, null);

  const startsAt =
    latestEndMs != null && latestEndMs > input.confirmedAt.getTime()
      ? new Date(latestEndMs)
      : new Date(input.confirmedAt.getTime());

  const expiresAt =
    input.durationDays != null && input.durationDays > 0
      ? new Date(startsAt.getTime() + input.durationDays * MS_PER_DAY)
      : null;

  return { startsAt, expiresAt };
}

type EntitlementDates = {
  startsAt: Date;
  expiresAt: Date | null;
  revokedAt: Date | null;
};

export function isEntitlementActive(
  row: EntitlementDates,
  at: Date = new Date(),
): boolean {
  if (row.revokedAt) return false;
  if (row.startsAt > at) return false;
  if (row.expiresAt && row.expiresAt <= at) return false;
  return true;
}

export function entitlementGrantsPackageAccess(entitlement: {
  isFree: boolean;
  customPriceGel: number | null;
  source: 'ADMIN_GRANT' | 'PAYMENT';
}): boolean {
  if (entitlement.isFree || entitlement.customPriceGel === 0) return true;
  if (entitlement.source === 'PAYMENT') return true;
  return false;
}

export function activeEntitlementWhere(at: Date = new Date()) {
  return {
    revokedAt: null,
    startsAt: { lte: at },
    OR: [{ expiresAt: null }, { expiresAt: { gt: at } }],
  };
}