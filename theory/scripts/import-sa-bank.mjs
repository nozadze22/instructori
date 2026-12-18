/**
 * Import normalized SA theory bank JSON into theory DB.
 *
 *   node scripts/import-sa-bank.mjs --file=scripts/fixtures/sa-bank-b.sample.json
 *   node scripts/import-sa-bank.mjs --file=./bank.json --publish
 *   node scripts/import-sa-bank.mjs --file=./bank.json --dry-run
 *
 * Env: DATABASE_URL (required). Optional AWS_* for remote image download→S3.
 * Local/http image URLs without AWS: stores original URL as imageUrl.
 */
import 'dotenv/config';
import { createHash, randomUUID } from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const args = Object.fromEntries(
  process.argv.slice(2).map((arg) => {
    const [k, ...rest] = arg.replace(/^--/, '').split('=');
    return [k, rest.length ? rest.join('=') : true];
  }),
);

const filePath = args.file
  ? path.resolve(String(args.file))
  : path.join(__dirname, 'fixtures', 'sa-bank-b.sample.json');
const dryRun = Boolean(args['dry-run']);
const publish = Boolean(args.publish);
const skipImages = Boolean(args['skip-images']);
const databaseUrl = process.env.DATABASE_URL?.trim();

if (!databaseUrl) {
  console.error('Set DATABASE_URL');
  process.exit(1);
}

const VALID_LICENSES = new Set([
  'AM',
  'A',
  'B',
  'C',
  'C1',
  'D',
  'D1',
  'T',
  'S',
  'TRAM',
  'MIL',
]);

async function downloadImage(url) {
  if (!url) return null;
  if (url.startsWith('data:')) return null;

  const response = await fetch(url);
  if (!response.ok) {
    console.warn(`  skip image ${url}: HTTP ${response.status}`);
    return null;
  }
  const contentType = response.headers.get('content-type') || 'image/jpeg';
  const buffer = Buffer.from(await response.arrayBuffer());
  return { buffer, contentType, sourceUrl: url };
}

async function uploadToS3(image) {
  const region = process.env.AWS_REGION?.trim();
  const bucket = process.env.AWS_BUCKET_NAME?.trim();
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY?.trim();

  if (!region || !bucket || !accessKeyId || !secretAccessKey) {
    return image.sourceUrl;
  }

  const { S3Client, PutObjectCommand } = await import('@aws-sdk/client-s3');
  const ext =
    image.contentType.includes('png')
      ? 'png'
      : image.contentType.includes('webp')
        ? 'webp'
        : 'jpg';
  const hash = createHash('sha1').update(image.buffer).digest('hex').slice(0, 16);
  const key = `theory/sa-import/${hash}.${ext}`;

  const client = new S3Client({
    region,
    credentials: { accessKeyId, secretAccessKey },
  });

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: image.buffer,
      ContentType: image.contentType,
    }),
  );

  return `https://${bucket}.s3.${region}.amazonaws.com/${key}`;
}

async function resolveImageUrl(raw) {
  if (!raw) return null;
  if (skipImages && /^https?:\/\//i.test(raw)) {
    return raw;
  }
  if (raw.startsWith('/') || raw.startsWith('./')) {
    return raw;
  }
  try {
    const downloaded = await downloadImage(raw);
    if (!downloaded) return raw;
    return await uploadToS3(downloaded);
  } catch (error) {
    console.warn(`  image resolve failed for ${raw}:`, error.message);
    return raw;
  }
}

async function main() {
  const raw = await readFile(filePath, 'utf8');
  const bank = JSON.parse(raw);

  if (!VALID_LICENSES.has(bank.licenseCategory)) {
    throw new Error(`Invalid licenseCategory: ${bank.licenseCategory}`);
  }
  if (!Array.isArray(bank.tickets) || bank.tickets.length === 0) {
    throw new Error('tickets[] is required');
  }

  console.log(
    `Import ${bank.licenseCategory}: ${bank.tickets.length} ticket(s) from ${filePath}`,
  );
  if (dryRun) {
    console.log('Dry run — no DB writes.');
    let q = 0;
    for (const t of bank.tickets) q += t.questions?.length ?? 0;
    console.log(`Would import ~${q} questions.`);
    return;
  }

  const client = new pg.Client({ connectionString: databaseUrl });
  await client.connect();

  let ticketsUpserted = 0;
  let questionsUpserted = 0;

  try {
    await client.query('BEGIN');

    for (const ticket of bank.tickets) {
      const number = Number(ticket.ticketNumber);
      if (!Number.isFinite(number) || number < 1) {
        throw new Error(`Invalid ticketNumber: ${ticket.ticketNumber}`);
      }
      const title =
        (ticket.title && String(ticket.title).trim()) || `ბილეთი №${number}`;
      const description =
        ticket.description != null ? String(ticket.description) : null;
      const questions = ticket.questions;
      if (!Array.isArray(questions) || questions.length === 0) {
        throw new Error(`Ticket ${number}: questions required`);
      }

      const existing = await client.query(
        `SELECT id FROM "Ticket"
         WHERE "licenseCategory" = $1::"LicenseCategory"
           AND category = 'THEORY'::"TicketCategory"
           AND number = $2`,
        [bank.licenseCategory, number],
      );

      let ticketId;
      if (existing.rowCount > 0) {
        ticketId = existing.rows[0].id;
        await client.query(
          `UPDATE "Ticket"
           SET title = $2, description = $3, "updatedAt" = NOW()
           WHERE id = $1`,
          [ticketId, title, description],
        );
      } else {
        ticketId = randomUUID();
        await client.query(
          `INSERT INTO "Ticket" (
             id, number, title, description, category, "licenseCategory",
             status, "publishedAt", "createdAt", "updatedAt"
           ) VALUES (
             $1, $2, $3, $4, 'THEORY'::"TicketCategory",
             $5::"LicenseCategory",
             $6::"TicketStatus", $7, NOW(), NOW()
           )`,
          [
            ticketId,
            number,
            title,
            description,
            bank.licenseCategory,
            publish ? 'PUBLISHED' : 'DRAFT',
            publish ? new Date() : null,
          ],
        );
      }

      if (publish) {
        await client.query(
          `UPDATE "Ticket"
           SET status = 'PUBLISHED'::"TicketStatus",
               "publishedAt" = COALESCE("publishedAt", NOW()),
               "updatedAt" = NOW()
           WHERE id = $1`,
          [ticketId],
        );
      }

      ticketsUpserted += 1;

      // Full replace per ticket (safe upsert when counts / sourceIds change).
      await client.query(`DELETE FROM "Question" WHERE "ticketId" = $1`, [ticketId]);

      let sortOrder = 0;
      for (const question of questions) {
        sortOrder += 1;
        const prompt = String(question.prompt ?? '').trim();
        const options = question.options;
        const correctIndex = Number(question.correctIndex);
        if (!prompt) throw new Error(`Ticket ${number} q${sortOrder}: empty prompt`);
        if (!Array.isArray(options) || options.length < 2 || options.length > 4) {
          throw new Error(
            `Ticket ${number} q${sortOrder}: need 2–4 options (got ${options?.length ?? 0})`,
          );
        }
        if (
          !Number.isInteger(correctIndex) ||
          correctIndex < 0 ||
          correctIndex >= options.length
        ) {
          throw new Error(`Ticket ${number} q${sortOrder}: bad correctIndex`);
        }

        const sourceId =
          question.sourceId != null && String(question.sourceId).trim()
            ? String(question.sourceId).trim()
            : `sa-${bank.licenseCategory}-t${number}-q${sortOrder}`;

        const imageUrl = await resolveImageUrl(question.imageUrl ?? null);
        const explanation =
          question.explanation != null && String(question.explanation).trim()
            ? String(question.explanation).trim()
            : null;

        const questionId = randomUUID();
        await client.query(
          `INSERT INTO "Question" (
             id, "ticketId", "sortOrder", prompt, "imageUrl", explanation,
             "sourceId", "createdAt", "updatedAt"
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())`,
          [
            questionId,
            ticketId,
            sortOrder,
            prompt,
            imageUrl,
            explanation,
            sourceId,
          ],
        );

        const optionIds = [];
        for (let i = 0; i < options.length; i += 1) {
          const optionId = randomUUID();
          optionIds.push(optionId);
          await client.query(
            `INSERT INTO "QuestionOption" (
               id, "questionId", "sortOrder", text, "createdAt", "updatedAt"
             ) VALUES ($1, $2, $3, $4, NOW(), NOW())`,
            [optionId, questionId, i, String(options[i]).trim()],
          );
        }

        await client.query(
          `UPDATE "Question" SET "correctOptionId" = $2, "updatedAt" = NOW() WHERE id = $1`,
          [questionId, optionIds[correctIndex]],
        );

        questionsUpserted += 1;
      }

      console.log(`  ticket #${number}: ${questions.length} question(s)`);
    }

    await client.query('COMMIT');
    console.log(
      `Done. tickets=${ticketsUpserted} questions=${questionsUpserted} publish=${publish}`,
    );
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
