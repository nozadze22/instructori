/**
 * Restore cash-paid instructors to ACTIVE + free package until 2026-12-28.
 *
 * Uses $queryRaw / $executeRaw because production payment/entitlement tables
 * are not always present on the generated Prisma client delegates.
 *
 * - Does NOT touch BLOCKED
 * - Skips deleted.* / @removed emails
 * - PENDING (or ACTIVE without package) → ACTIVE + ADMIN free entitlement to Dec 28
 *
 * Dry-run:
 *   ALLOW_PRODUCTION_DB=1 PRODUCTION_DATABASE_URL="..." pnpm exec tsx scripts/restore-cash-instructors-until-28.mjs
 * Apply:
 *   ... pnpm exec tsx scripts/restore-cash-instructors-until-28.mjs --apply
 */

import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { PrismaNeon } from '@prisma/adapter-neon';
import { resolveProductionDatabaseUrl } from './lib/db-environment.mjs';

const apply = process.argv.includes('--apply');
const EXPIRES_AT = new Date('2026-12-28T23:59:59.999Z');
const REASON = 'Cash migration bridge until 2026-12-28 (online payments after)';

async function loadPrisma(connectionString) {
  const { PrismaClient } = await import('../src/generated/prisma/client.ts');
  return new PrismaClient({
    adapter: new PrismaNeon({ connectionString }),
  });
}

function isRemovedEmail(email) {
  return String(email).includes('@removed') || String(email).startsWith('deleted.');
}

function isTestEmail(email) {
  const e = String(email).toLowerCase();
  return (
    e.endsWith('.local') ||
    e.includes('+bog@') ||
    e.startsWith('probe')
  );
}

async function main() {
  const url = resolveProductionDatabaseUrl() || process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error('Set PRODUCTION_DATABASE_URL (recommended) or DATABASE_URL');
  }
  process.env.ALLOW_PRODUCTION_DB = '1';

  const prisma = await loadPrisma(url);

  const services = await prisma.$queryRaw`
    SELECT id, slug, name, "durationDays", "priceGel"
    FROM "PlatformService"
    WHERE "isActive" = true
    ORDER BY "sortOrder" ASC, "createdAt" ASC
  `;

  if (!services.length) {
    throw new Error('No active PlatformService — cannot grant packages');
  }

  // Prefer main paid package ("new" / ახალი შესაძლებლობა), never test_packeg
  const service =
    services.find((s) => s.slug === 'new') ??
    services.find((s) => !/test/i.test(`${s.slug} ${s.name}`)) ??
    services[0];

  const instructors = await prisma.user.findMany({
    where: { role: 'INSTRUCTOR' },
    orderBy: { createdAt: 'asc' },
    select: {
      id: true,
      email: true,
      fullName: true,
      accessStatus: true,
      accessSource: true,
    },
  });

  const packageRows = await prisma.$queryRaw`
    SELECT e."instructorId"
    FROM "InstructorServiceEntitlement" e
    WHERE e."revokedAt" IS NULL
      AND e."startsAt" <= NOW()
      AND (e."expiresAt" IS NULL OR e."expiresAt" > NOW())
      AND (e."isFree" = true OR e."customPriceGel" = 0 OR e.source = 'PAYMENT')
  `;
  const hasPackageIds = new Set(packageRows.map((r) => r.instructorId));

  const admins = await prisma.user.findMany({
    where: { role: 'ADMIN' },
    take: 1,
    select: { id: true, email: true },
  });
  const admin = admins[0] ?? null;

  const plan = {
    service: { id: service.id, slug: service.slug, name: service.name },
    expiresAt: EXPIRES_AT.toISOString(),
    adminGrantBy: admin?.email ?? null,
    restore: [],
    skip: [],
  };

  for (const user of instructors) {
    if (user.accessStatus === 'BLOCKED') {
      plan.skip.push({ email: user.email, reason: 'blocked' });
      continue;
    }
    if (isRemovedEmail(user.email)) {
      plan.skip.push({ email: user.email, reason: 'removed_account' });
      continue;
    }
    if (isTestEmail(user.email)) {
      plan.skip.push({ email: user.email, reason: 'test_account' });
      continue;
    }

    const hasPackage = hasPackageIds.has(user.id);
    if (user.accessStatus === 'ACTIVE' && hasPackage) {
      plan.skip.push({
        email: user.email,
        reason: 'already_active_with_package',
      });
      continue;
    }

    plan.restore.push({
      id: user.id,
      email: user.email,
      from: `${user.accessStatus}/${user.accessSource ?? '—'}`,
      hasPackage,
      action: hasPackage
        ? 'set_ACTIVE_only'
        : 'set_ACTIVE_and_grant_free_until_28',
    });
  }

  console.log(
    JSON.stringify(
      {
        mode: apply ? 'APPLY' : 'DRY-RUN',
        totals: {
          instructors: instructors.length,
          restore: plan.restore.length,
          skip: plan.skip.length,
        },
        plan,
      },
      null,
      2,
    ),
  );

  if (!apply) {
    await prisma.$disconnect();
    return;
  }

  const now = new Date();

  for (const row of plan.restore) {
    await prisma.user.update({
      where: { id: row.id },
      data: {
        accessStatus: 'ACTIVE',
        accessSource: 'ADMIN',
        accessGrantedAt: now,
      },
    });

    if (row.action === 'set_ACTIVE_and_grant_free_until_28') {
      // Revoke overlapping open grants for same service (same as app grant())
      await prisma.$executeRaw`
        UPDATE "InstructorServiceEntitlement"
        SET "revokedAt" = ${now}, "updatedAt" = ${now}
        WHERE "instructorId" = ${row.id}
          AND "serviceId" = ${service.id}
          AND "revokedAt" IS NULL
      `;

      const id = randomUUID();
      await prisma.$executeRaw`
        INSERT INTO "InstructorServiceEntitlement" (
          id,
          "instructorId",
          "serviceId",
          "isFree",
          "customPriceGel",
          "startsAt",
          "expiresAt",
          reason,
          "grantedById",
          "revokedAt",
          source,
          "createdAt",
          "updatedAt"
        ) VALUES (
          ${id},
          ${row.id},
          ${service.id},
          true,
          NULL,
          ${now},
          ${EXPIRES_AT},
          ${REASON},
          ${admin?.id ?? null},
          NULL,
          'ADMIN_GRANT'::"ServiceEntitlementSource",
          ${now},
          ${now}
        )
      `;
    }
  }

  console.log(`Applied restore for ${plan.restore.length} instructors.`);
  await prisma.$disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
