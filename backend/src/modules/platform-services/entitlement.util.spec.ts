import {
  computeStackedPaymentEntitlementPeriod,
  IndefiniteEntitlementBlocksPaymentError,
  isEntitlementActive,
  MS_PER_DAY,
} from './entitlement.util';

const d = (iso: string) => new Date(iso);

describe('computeStackedPaymentEntitlementPeriod', () => {
  const durationDays = 30;

  it('first purchase without existing entitlement', () => {
    const confirmedAt = d('2025-12-20T12:00:00.000Z');
    const { startsAt, expiresAt } = computeStackedPaymentEntitlementPeriod({
      confirmedAt,
      durationDays,
      existing: [],
    });
    expect(startsAt).toEqual(confirmedAt);
    expect(expiresAt).toEqual(
      new Date(confirmedAt.getTime() + durationDays * MS_PER_DAY),
    );
  });

  it('renewal with 12 days remaining on active entitlement', () => {
    const currentStart = d('2025-12-01T00:00:00.000Z');
    const currentEnd = d('2025-12-31T00:00:00.000Z');
    const confirmedAt = d('2025-12-20T12:00:00.000Z');

    const { startsAt, expiresAt } = computeStackedPaymentEntitlementPeriod({
      confirmedAt,
      durationDays,
      existing: [
        {
          startsAt: currentStart,
          expiresAt: currentEnd,
          revokedAt: null,
        },
      ],
    });

    expect(startsAt).toEqual(currentEnd);
    expect(expiresAt).toEqual(
      new Date(currentEnd.getTime() + durationDays * MS_PER_DAY),
    );
  });

  it('renewal with an existing scheduled entitlement extends the chain', () => {
    const confirmedAt = d('2025-12-20T12:00:00.000Z');
    const scheduledEnd = d('2026-01-30T00:00:00.000Z');

    const { startsAt, expiresAt } = computeStackedPaymentEntitlementPeriod({
      confirmedAt,
      durationDays,
      existing: [
        {
          startsAt: d('2025-12-01T00:00:00.000Z'),
          expiresAt: d('2025-12-31T00:00:00.000Z'),
          revokedAt: null,
        },
        {
          startsAt: d('2025-12-31T00:00:00.000Z'),
          expiresAt: scheduledEnd,
          revokedAt: null,
        },
      ],
    });

    expect(startsAt).toEqual(scheduledEnd);
    expect(expiresAt).toEqual(
      new Date(scheduledEnd.getTime() + durationDays * MS_PER_DAY),
    );
  });

  it('multiple consecutive renewals stack from the latest expiration', () => {
    const confirmedAt = d('2026-02-15T10:00:00.000Z');
    const latestEnd = d('2026-03-01T00:00:00.000Z');

    const { startsAt, expiresAt } = computeStackedPaymentEntitlementPeriod({
      confirmedAt,
      durationDays,
      existing: [
        {
          startsAt: d('2025-12-01T00:00:00.000Z'),
          expiresAt: d('2025-12-31T00:00:00.000Z'),
          revokedAt: null,
        },
        {
          startsAt: d('2025-12-31T00:00:00.000Z'),
          expiresAt: d('2026-01-30T00:00:00.000Z'),
          revokedAt: null,
        },
        {
          startsAt: d('2026-01-30T00:00:00.000Z'),
          expiresAt: latestEnd,
          revokedAt: null,
        },
      ],
    });

    expect(startsAt).toEqual(latestEnd);
    expect(expiresAt).toEqual(
      new Date(latestEnd.getTime() + durationDays * MS_PER_DAY),
    );
  });

  it('expired entitlements only — start at payment confirmation', () => {
    const confirmedAt = d('2026-02-01T12:00:00.000Z');
    const { startsAt, expiresAt } = computeStackedPaymentEntitlementPeriod({
      confirmedAt,
      durationDays,
      existing: [
        {
          startsAt: d('2025-11-01T00:00:00.000Z'),
          expiresAt: d('2025-12-01T00:00:00.000Z'),
          revokedAt: null,
        },
      ],
    });

    expect(startsAt).toEqual(confirmedAt);
    expect(expiresAt).toEqual(
      new Date(confirmedAt.getTime() + durationDays * MS_PER_DAY),
    );
  });

  it('ignores revoked entitlements when stacking', () => {
    const confirmedAt = d('2025-12-10T12:00:00.000Z');
    const { startsAt, expiresAt } = computeStackedPaymentEntitlementPeriod({
      confirmedAt,
      durationDays,
      existing: [
        {
          startsAt: d('2025-12-01T00:00:00.000Z'),
          expiresAt: d('2026-01-01T00:00:00.000Z'),
          revokedAt: d('2025-12-05T00:00:00.000Z'),
        },
      ],
    });

    expect(startsAt).toEqual(confirmedAt);
    expect(expiresAt).toEqual(
      new Date(confirmedAt.getTime() + durationDays * MS_PER_DAY),
    );
  });

  it('throws when a non-revoked indefinite entitlement exists', () => {
    expect(() =>
      computeStackedPaymentEntitlementPeriod({
        confirmedAt: d('2025-12-20T12:00:00.000Z'),
        durationDays,
        existing: [
          {
            startsAt: d('2025-12-01T00:00:00.000Z'),
            expiresAt: null,
            revokedAt: null,
          },
        ],
      }),
    ).toThrow(IndefiniteEntitlementBlocksPaymentError);
  });
});

describe('featured placement access with stacked renewals', () => {
  it('active period grants access; scheduled renewal does not overlap access', () => {
    const duringFirst = d('2025-12-15T12:00:00.000Z');
    const active = {
      startsAt: d('2025-12-01T00:00:00.000Z'),
      expiresAt: d('2025-12-31T00:00:00.000Z'),
      revokedAt: null,
    };
    const scheduled = {
      startsAt: d('2025-12-31T00:00:00.000Z'),
      expiresAt: d('2026-01-30T00:00:00.000Z'),
      revokedAt: null,
    };

    expect(isEntitlementActive(active, duringFirst)).toBe(true);
    expect(isEntitlementActive(scheduled, duringFirst)).toBe(false);
  });
});