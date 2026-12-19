/**
 * Copy theory bank (tickets, questions, options) from dev Neon → production Neon.
 *
 *   node scripts/copy-theory-bank-dev-to-prod.mjs --dry-run
 *   node scripts/copy-theory-bank-dev-to-prod.mjs --confirm
 *   node scripts/copy-theory-bank-dev-to-prod.mjs --confirm --resume
 */
import 'dotenv/config';
import pg from 'pg';

const args = Object.fromEntries(
  process.argv.slice(2).map((arg) => {
    const [k, ...rest] = arg.replace(/^--/, '').split('=');
    return [k, rest.length ? rest.join('=') : true];
  }),
);

const dryRun = Boolean(args['dry-run']);
const confirm = Boolean(args.confirm);
const resume = Boolean(args.resume);
const fresh = Boolean(args.fresh);

const sourceUrl = (
  process.env.SOURCE_DATABASE_URL ??
  process.env.DEV_DATABASE_URL ??
  process.env.DATABASE_URL
)?.trim();

let targetUrl = (
  process.env.TARGET_DATABASE_URL ?? process.env.PRODUCTION_DATABASE_URL
)?.trim();
const targetDirect = process.env.DIRECT_DATABASE_URL?.trim();
if (targetDirect) targetUrl = targetDirect;

if (!sourceUrl || !targetUrl) {
  console.error('Need DATABASE_URL (dev) and PRODUCTION_DATABASE_URL / DIRECT_DATABASE_URL.');
  process.exit(1);
}
if (sourceUrl === targetUrl) {
  console.error('Source and target must differ.');
  process.exit(1);
}
if (!dryRun && !confirm) {
  console.error('Use --confirm to write production (or --dry-run).');
  process.exit(1);
}

function hostHint(url) {
  try {
    return new URL(url.replace(/^postgres(ql)?:\/\//, 'http://')).hostname;
  } catch {
    return '(unknown)';
  }
}

function makeClient(url) {
  const client = new pg.Client({ connectionString: url });
  client.on('error', (err) => {
    console.warn('pg client error:', err.message);
  });
  return client;
}

async function counts(client, label) {
  const t = await client.query(`SELECT COUNT(*)::int AS c FROM "Ticket"`);
  const q = await client.query(`SELECT COUNT(*)::int AS c FROM "Question"`);
  const pool = await client.query(
    `SELECT COUNT(*)::int AS c
     FROM "Question" q
     JOIN "Ticket" t ON t.id = q."ticketId"
     WHERE q."correctOptionId" IS NOT NULL
       AND t.status = 'PUBLISHED'::"TicketStatus"
       AND t.category = 'THEORY'::"TicketCategory"`,
  );
  console.log(
    `${label}: tickets=${t.rows[0].c} questions=${q.rows[0].c} exam-pool=${pool.rows[0].c}`,
  );
}

async function withDb(url, fn) {
  const client = makeClient(url);
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end();
  }
}

function groupByTicket(questions, options) {
  const qByTicket = new Map();
  for (const q of questions) {
    if (!qByTicket.has(q.ticketId)) qByTicket.set(q.ticketId, []);
    qByTicket.get(q.ticketId).push(q);
  }
  const oByQuestion = new Map();
  for (const o of options) {
    if (!oByQuestion.has(o.questionId)) oByQuestion.set(o.questionId, []);
    oByQuestion.get(o.questionId).push(o);
  }
  return { qByTicket, oByQuestion };
}

async function insertTicketBundle(client, ticket, questions, oByQuestion) {
  await client.query(
    `INSERT INTO "Ticket" (
       id, number, title, description, category, "licenseCategory",
       status, "publishedAt", "createdAt", "updatedAt"
     ) VALUES (
       $1, $2, $3, $4, $5::"TicketCategory", $6::"LicenseCategory",
       $7::"TicketStatus", $8, $9, $10
     )`,
    [
      ticket.id,
      ticket.number,
      ticket.title,
      ticket.description,
      ticket.category,
      ticket.licenseCategory,
      ticket.status,
      ticket.publishedAt,
      ticket.createdAt,
      ticket.updatedAt,
    ],
  );

  for (const row of questions) {
    await client.query(
      `INSERT INTO "Question" (
         id, "ticketId", "sortOrder", prompt, "imageUrl", explanation,
         "sourceId", "correctOptionId", "createdAt", "updatedAt"
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, NULL, $8, $9)`,
      [
        row.id,
        row.ticketId,
        row.sortOrder,
        row.prompt,
        row.imageUrl,
        row.explanation,
        row.sourceId,
        row.createdAt,
        row.updatedAt,
      ],
    );
    for (const opt of oByQuestion.get(row.id) ?? []) {
      await client.query(
        `INSERT INTO "QuestionOption" (
           id, "questionId", "sortOrder", text, "createdAt", "updatedAt"
         ) VALUES ($1, $2, $3, $4, $5, $6)`,
        [opt.id, opt.questionId, opt.sortOrder, opt.text, opt.createdAt, opt.updatedAt],
      );
    }
    if (row.correctOptionId) {
      await client.query(`UPDATE "Question" SET "correctOptionId" = $2 WHERE id = $1`, [
        row.id,
        row.correctOptionId,
      ]);
    }
  }
}

async function clearTarget() {
  await withDb(targetUrl, async (dst) => {
    await dst.query('BEGIN');
    await dst.query('DELETE FROM "ExamAnswer"');
    await dst.query('DELETE FROM "ExamAttempt"');
    await dst.query('UPDATE "Question" SET "correctOptionId" = NULL');
    await dst.query('DELETE FROM "QuestionOption"');
    await dst.query('DELETE FROM "Question"');
    await dst.query('DELETE FROM "Ticket"');
    await dst.query('COMMIT');
  });
  console.log('Cleared production theory tables.');
}

async function copyOneTicket(ticket, qByTicket, oByQuestion, attempts = 3) {
  const qs = qByTicket.get(ticket.id) ?? [];
  let lastError;
  for (let tryNum = 1; tryNum <= attempts; tryNum += 1) {
    try {
      await withDb(targetUrl, async (dst) => {
        await dst.query('BEGIN');
        await insertTicketBundle(dst, ticket, qs, oByQuestion);
        await dst.query('COMMIT');
      });
      return;
    } catch (error) {
      lastError = error;
      console.warn(
        `  retry ticket ${ticket.licenseCategory} #${ticket.number} (${tryNum}/${attempts}):`,
        error.message,
      );
    }
  }
  throw lastError;
}

async function main() {
  console.log(`Source: ${hostHint(sourceUrl)}`);
  console.log(`Target: ${hostHint(targetUrl)}`);

  await withDb(sourceUrl, (c) => counts(c, 'DEV (source)'));
  if (!dryRun) await withDb(targetUrl, (c) => counts(c, 'PROD (before)'));

  const { tickets, questions, options } = await withDb(sourceUrl, async (src) => {
    const tickets = (
      await src.query(
        `SELECT id, number, title, description, category::text, "licenseCategory"::text,
                status::text, "publishedAt", "createdAt", "updatedAt"
         FROM "Ticket"
         ORDER BY "licenseCategory", category, number`,
      )
    ).rows;
    const questions = (
      await src.query(
        `SELECT id, "ticketId", "sortOrder", prompt, "imageUrl", explanation, "sourceId",
                "correctOptionId", "createdAt", "updatedAt"
         FROM "Question"
         ORDER BY "ticketId", "sortOrder"`,
      )
    ).rows;
    const options = (
      await src.query(
        `SELECT id, "questionId", "sortOrder", text, "createdAt", "updatedAt"
         FROM "QuestionOption"
         ORDER BY "questionId", "sortOrder"`,
      )
    ).rows;
    return { tickets, questions, options };
  });

  const { qByTicket, oByQuestion } = groupByTicket(questions, options);
  console.log(
    `Plan: ${tickets.length} tickets, ${questions.length} questions, ${options.length} options.`,
  );
  if (dryRun) return;

  if (fresh || !resume) {
    await clearTarget();
  }

  let existing = new Set();
  if (resume) {
    await withDb(targetUrl, async (dst) => {
      const r = await dst.query(`SELECT id FROM "Ticket"`);
      existing = new Set(r.rows.map((x) => x.id));
    });
    console.log(`Resume: skipping ${existing.size} ticket(s) already on prod.`);
  }

  let done = 0;
  for (const ticket of tickets) {
    if (existing.has(ticket.id)) {
      done += 1;
      continue;
    }
    await copyOneTicket(ticket, qByTicket, oByQuestion);
    done += 1;
    if (done % 20 === 0 || done === tickets.length) {
      console.log(`  … ${done}/${tickets.length} tickets`);
    }
  }

  await withDb(targetUrl, (c) => counts(c, 'PROD (after)'));
  console.log('Done.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});