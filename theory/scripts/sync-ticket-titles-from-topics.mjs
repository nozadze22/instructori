/**
 * Updates Ticket.title (and optional description) from topics-b-ka.json for B THEORY tickets 1–30.
 *
 *   node scripts/sync-ticket-titles-from-topics.mjs
 *   node scripts/sync-ticket-titles-from-topics.mjs --dry-run
 */
import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const topicsPath = path.join(__dirname, 'topics-b-ka.json');

const dryRun = process.argv.includes('--dry-run');

function stripNumberPrefix(title) {
  return String(title).replace(/^\d+\.\s*/, '').trim();
}

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is required');
  }

  const topics = JSON.parse(await readFile(topicsPath, 'utf8'));
  if (!Array.isArray(topics) || topics.length < 30) {
    throw new Error('topics-b-ka.json must contain at least 30 titles');
  }

  const client = new pg.Client({ connectionString: databaseUrl });
  await client.connect();

  try {
    for (let i = 0; i < 30; i += 1) {
      const number = i + 1;
      const topic = topics[i].trim();
      const title = `${number}. ${topic}`;

      const { rows } = await client.query(
        `SELECT id, title FROM "Ticket"
         WHERE "licenseCategory" = 'B'::"LicenseCategory"
           AND category = 'THEORY'::"TicketCategory"
           AND number = $1`,
        [number],
      );

      if (rows.length === 0) {
        console.warn(`Ticket #${number}: not found, skipped`);
        continue;
      }

      const prev = rows[0].title;
      if (prev === title) {
        console.log(`Ticket #${number}: unchanged`);
        continue;
      }

      console.log(`Ticket #${number}:`);
      console.log(`  − ${prev}`);
      console.log(`  + ${title}`);

      if (!dryRun) {
        await client.query(
          `UPDATE "Ticket" SET title = $2, "updatedAt" = NOW() WHERE id = $1`,
          [rows[0].id, title],
        );
      }
    }
  } finally {
    await client.end();
  }

  console.log(dryRun ? 'Dry run complete.' : 'Titles updated.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});