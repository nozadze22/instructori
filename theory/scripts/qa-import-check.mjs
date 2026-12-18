/**
 * Quick QA against theory DB after SA import.
 *   node scripts/qa-import-check.mjs
 */
import 'dotenv/config';
import pg from 'pg';

const databaseUrl = process.env.DATABASE_URL?.trim();
if (!databaseUrl) {
  console.error('Set DATABASE_URL');
  process.exit(1);
}

const client = new pg.Client({ connectionString: databaseUrl });
await client.connect();

const CHECKS = [
  { license: 'B', minPool: 30, label: 'B' },
  { license: 'A', minPool: 30, label: 'A' },
  { license: 'AM', minPool: 20, label: 'AM' },
  { license: 'C', minPool: 40, label: 'C' },
  { license: 'C1', minPool: 35, label: 'C1' },
  { license: 'D', minPool: 40, label: 'D' },
  { license: 'D1', minPool: 35, label: 'D1' },
  { license: 'T', minPool: 30, label: 'T' },
  { license: 'S', minPool: 30, label: 'S' },
  { license: 'TRAM', minPool: 30, label: 'TRAM' },
  { license: 'MIL', minPool: 30, label: 'MIL' },
];

try {
  for (const { license, minPool, label } of CHECKS) {
    const tickets = await client.query(
      `SELECT number, title, status,
              (SELECT COUNT(*)::int FROM "Question" q WHERE q."ticketId" = t.id) AS questions
       FROM "Ticket" t
       WHERE category = 'THEORY'::"TicketCategory"
         AND "licenseCategory" = $1::"LicenseCategory"
       ORDER BY number ASC
       LIMIT 5`,
      [license],
    );

    const pool = await client.query(
      `SELECT COUNT(*)::int AS c
       FROM "Question" q
       JOIN "Ticket" t ON t.id = q."ticketId"
       WHERE q."correctOptionId" IS NOT NULL
         AND t.status = 'PUBLISHED'::"TicketStatus"
         AND t.category = 'THEORY'::"TicketCategory"
         AND t."licenseCategory" = $1::"LicenseCategory"`,
      [license],
    );

    const count = pool.rows[0].c;
    console.log(`\n[${label}] sample tickets:`, tickets.rows);
    console.log(`[${label}] published exam pool:`, count);
    console.log(
      count >= minPool
        ? `QA: ${label} exam pool ready (${count} >= ${minPool})`
        : `QA: ${label} exam pool not ready (${count}/${minPool})`,
    );
  }
} finally {
  await client.end();
}