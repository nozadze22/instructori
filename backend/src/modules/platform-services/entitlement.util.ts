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

export function activeEntitlementWhere(at: Date = new Date()) {
  return {
    revokedAt: null,
    startsAt: { lte: at },
    OR: [{ expiresAt: null }, { expiresAt: { gt: at } }],
  };
}