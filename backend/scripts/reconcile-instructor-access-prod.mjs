/**
 * Production: align instructor accessStatus with packages / payments policy.
 *
 * Rules:
 * - BLOCKED → unchanged
 * - Active paid entitlement or PAID fulfilled order → ACTIVE + PAYMENT
 * - Active free (admin) entitlement → ACTIVE + ADMIN
 * - Everyone else → PENDING (must pay or get admin grant)
 *
 * Usage (dry-run):
 *   ALLOW_PRODUCTION_DB=1 PRODUCTION_DATABASE_URL="postgresql://..." pnpm reconcile:instructor-access
 *
 * Apply:
 *   ... pnpm reconcile:instructor-access -- --apply
 */

import 'dotenv/config';
import { PrismaNeon } from '@prisma/adapter-neon';
import { resolveProductionDatabaseUrl } from './lib/db-environment.mjs';

const apply = process.argv.includes('--apply');

async function loadPrisma(connectionString) {
  const { PrismaClient } = await import('../src/generated/prisma/client.ts');
  return new PrismaClient({
    adapter: new PrismaNeon({ connectionString }),
  });
}

async function loadInstructorContext(prisma) {
  const rows = await prisma.$queryRaw`
    SELECT
      u.id AS "instructorId",
      (SELECT COUNT(*)::int FROM "PaymentOrder" po
        WHERE po."instructorId" = u.id AND po.status = 'PAID' AND po."entitlementId" IS NOT NULL) AS paid_fulfilled,
      (SELECT COUNT(*)::int FROM "PaymentOrder" po
        WHERE po."instructorId" = u.id AND po.status = 'PAID' AND po."entitlementId" IS NULL) AS paid_unfulfilled,
      (SELECT COUNT(*)::int FROM "InstructorServiceEntitlement" e
        WHERE e."instructorId" = u.id AND e."revokedAt" IS NULL
          AND e."startsAt" <= NOW()
          AND (e."expiresAt" IS NULL OR e."expiresAt" > NOW())
          AND (e."isFree" = true OR e."customPriceGel" = 0)) AS free_active,
      (SELECT COUNT(*)::int FROM "InstructorServiceEntitlement" e
        WHERE e."instructorId" = u.id AND e."revokedAt" IS NULL
          AND e."startsAt" <= NOW()
          AND (e."expiresAt" IS NULL OR e."expiresAt" > NOW())
          AND e.source = 'PAYMENT') AS paid_ent_active
    FROM "User" u
    WHERE u.role = 'INSTRUCTOR'
  `;
  return new Map(rows.map((row) => [row.instructorId, row]));
}

function decide(user, ctx) {
  if (user.accessStatus === 'BLOCKED') {
    return { target: 'BLOCKED', source: user.accessSource, reason: 'blocked' };
  }
  if (!ctx) {
    return { target: 'PENDING', source: null, reason: 'no_context' };
  }
  if (ctx.paid_unfulfilled > 0) {
    return {
      target: user.accessStatus,
      source: user.accessSource,
      reason: 'needs_fulfillment',
      warn: `PAID order without entitlement (${ctx.paid_unfulfilled}) — run receipt sync / fulfill`,
    };
  }
  if (ctx.paid_fulfilled > 0 || ctx.paid_ent_active > 0) {
    return { target: 'ACTIVE', source: 'PAYMENT', reason: 'paid' };
  }
  if (ctx.free_active > 0) {
    return { target: 'ACTIVE', source: 'ADMIN', reason: 'free_entitlement' };
  }
  return { target: 'PENDING', source: null, reason: 'no_package' };
}

async function main() {
  const url = resolveProductionDatabaseUrl() || process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error('Set PRODUCTION_DATABASE_URL (recommended) or DATABASE_URL');
  }
  process.env.ALLOW_PRODUCTION_DB = '1';

  const prisma = await loadPrisma(url);

  const instructors = await prisma.user.findMany({
    where: { role: 'INSTRUCTOR' },
    orderBy: { createdAt: 'asc' },
    select: {
      id: true,
      email: true,
      fullName: true,
      accessStatus: true,
      accessSource: true,
      createdAt: true,
    },
  });

  console.log(`Instructors: ${instructors.length} (${apply ? 'APPLY' : 'DRY-RUN'})`);

  const contextById = await loadInstructorContext(prisma);
  const summary = { keep: 0, update: 0, warn: 0 };
  const changes = [];

  for (const user of instructors) {
    const plan = decide(user, contextById.get(user.id));
    if (plan.warn) {
      summary.warn += 1;
      console.log(`WARN ${user.email} — ${plan.warn}`);
    }

    const needsUpdate =
      user.accessStatus !== plan.target ||
      (plan.target === 'ACTIVE' && user.accessSource !== plan.source) ||
      (plan.target === 'PENDING' &&
        (user.accessStatus !== 'PENDING' || user.accessSource != null));

    if (!needsUpdate) {
      summary.keep += 1;
      continue;
    }

    summary.update += 1;
    changes.push({
      email: user.email,
      from: `${user.accessStatus}/${user.accessSource ?? '—'}`,
      to: `${plan.target}/${plan.source ?? '—'}`,
      reason: plan.reason,
    });

    if (apply) {
      if (plan.target === 'BLOCKED') continue;
      if (plan.target === 'PENDING') {
        await prisma.user.update({
          where: { id: user.id },
          data: {
            accessStatus: 'PENDING',
            accessSource: null,
            accessGrantedAt: null,
          },
        });
      } else {
        await prisma.user.update({
          where: { id: user.id },
          data: {
            accessStatus: 'ACTIVE',
            accessSource: plan.source,
            accessGrantedAt: new Date(),
          },
        });
      }
    }
  }

  console.log(JSON.stringify({ summary, changes }, null, 2));

  await prisma.$disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});