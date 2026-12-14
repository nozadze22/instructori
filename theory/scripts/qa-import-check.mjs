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

try {
  const tickets = await client.query(
    `SELECT number, title, status, "licenseCategory",
            (SELECT COUNT(*)::int FROM "Question" q WHERE q."ticketId" = t.id) AS questions
     FROM "Ticket" t
     WHERE category = 'THEORY'::"TicketCategory"
       AND "licenseCategory" = 'B'::"LicenseCategory"
     ORDER BY number ASC`,
  );

  const pool = await client.query(
    `SELECT COUNT(*)::int AS c
     FROM "Question" q
     JOIN "Ticket" t ON t.id = q."ticketId"
     WHERE q."correctOptionId" IS NOT NULL
       AND t.status = 'PUBLISHED'::"TicketStatus"
       AND t.category = 'THEORY'::"TicketCategory"
       AND t."licenseCategory" = 'B'::"LicenseCategory"`,
  );

  const sample = await client.query(
    `SELECT q.prompt, q."sourceId",
            (SELECT COUNT(*)::int FROM "QuestionOption" o WHERE o."questionId" = q.id) AS options
     FROM "Question" q
     JOIN "Ticket" t ON t.id = q."ticketId"
     WHERE t."licenseCategory" = 'B'::"LicenseCategory"
       AND t.category = 'THEORY'::"TicketCategory"
     ORDER BY t.number, q."sortOrder"
     LIMIT 5`,
  );

  console.log('B THEORY tickets:', tickets.rows);
  console.log('Published exam pool size:', pool.rows[0].c);
  console.log('Sample questions:', sample.rows);
  console.log(
    pool.rows[0].c >= 30
      ? 'QA: exam pool ready for B (30+)'
      : `QA: exam pool not ready yet (${pool.rows[0].c}/30) — import full SA dump`,
  );
} finally {
  await client.end();
}
