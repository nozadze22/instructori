import 'dotenv/config';
import pg from 'pg';

const sourceUrl = process.env.MAIN_DATABASE_URL?.trim();
const targetUrl = process.env.DATABASE_URL?.trim();

if (!sourceUrl) {
  throw new Error('MAIN_DATABASE_URL is required (main backend Postgres)');
}
if (!targetUrl) {
  throw new Error('DATABASE_URL is required (license-service Neon)');
}
if (sourceUrl === targetUrl) {
  throw new Error('MAIN_DATABASE_URL and DATABASE_URL must be different databases');
}

const BATCH = 250;

function placeholders(rowCount, colCount) {
  const rows = [];
  for (let r = 0; r < rowCount; r += 1) {
    const cols = [];
    for (let c = 0; c < colCount; c += 1) {
      cols.push(`$${r * colCount + c + 1}`);
    }
    rows.push(`(${cols.join(',')})`);
  }
  return rows.join(',');
}

async function copyCenters(source, target) {
  const { rows } = await source.query(
    `SELECT id, "saCenterId", "nameKa", "examRegionId", "isActive", "createdAt", "updatedAt"
     FROM "ExamBookingCenter"`,
  );
  if (!rows.length) return 0;

  const values = rows.flatMap((row) => [
    row.id,
    row.saCenterId,
    row.nameKa,
    row.examRegionId,
    row.isActive,
    row.createdAt,
    row.updatedAt,
  ]);

  await target.query(
    `INSERT INTO "ExamBookingCenter"
      (id, "saCenterId", "nameKa", "examRegionId", "isActive", "createdAt", "updatedAt")
     VALUES ${placeholders(rows.length, 7)}
     ON CONFLICT (id) DO UPDATE SET
       "saCenterId" = EXCLUDED."saCenterId",
       "nameKa" = EXCLUDED."nameKa",
       "examRegionId" = EXCLUDED."examRegionId",
       "isActive" = EXCLUDED."isActive",
       "updatedAt" = EXCLUDED."updatedAt"`,
    values,
  );
  return rows.length;
}

async function copySyncState(source, target) {
  const { rows } = await source.query(
    `SELECT id, "lastStartedAt", "lastFinishedAt", "lastSuccessAt", "lastError", "baselineReady", "updatedAt"
     FROM "ExamSlotSyncState"`,
  );
  if (!rows.length) return 0;

  const values = rows.flatMap((row) => [
    row.id,
    row.lastStartedAt,
    row.lastFinishedAt,
    row.lastSuccessAt,
    row.lastError,
    row.baselineReady,
    row.updatedAt,
  ]);

  await target.query(
    `INSERT INTO "ExamSlotSyncState"
      (id, "lastStartedAt", "lastFinishedAt", "lastSuccessAt", "lastError", "baselineReady", "updatedAt")
     VALUES ${placeholders(rows.length, 7)}
     ON CONFLICT (id) DO UPDATE SET
       "lastStartedAt" = EXCLUDED."lastStartedAt",
       "lastFinishedAt" = EXCLUDED."lastFinishedAt",
       "lastSuccessAt" = EXCLUDED."lastSuccessAt",
       "lastError" = EXCLUDED."lastError",
       "baselineReady" = EXCLUDED."baselineReady",
       "updatedAt" = EXCLUDED."updatedAt"`,
    values,
  );
  return rows.length;
}

async function copySnapshots(source, target) {
  let copied = 0;
  let offset = 0;
  for (;;) {
    const { rows } = await source.query(
      `SELECT id, "centerId", "categoryCode", "isFirstAttempt", "examDate", "timeFrameId",
              "timeLabel", "priceGel", "fetchedAt"
       FROM "ExamSlotSnapshot"
       ORDER BY id
       LIMIT $1 OFFSET $2`,
      [BATCH, offset],
    );
    if (!rows.length) break;

    const values = rows.flatMap((row) => [
      row.id,
      row.centerId,
      row.categoryCode,
      row.isFirstAttempt,
      row.examDate,
      row.timeFrameId,
      row.timeLabel,
      row.priceGel,
      row.fetchedAt,
    ]);

    await target.query(
      `INSERT INTO "ExamSlotSnapshot"
        (id, "centerId", "categoryCode", "isFirstAttempt", "examDate", "timeFrameId",
         "timeLabel", "priceGel", "fetchedAt")
       VALUES ${placeholders(rows.length, 9)}
       ON CONFLICT ("centerId", "categoryCode", "isFirstAttempt", "timeFrameId") DO UPDATE SET
         id = EXCLUDED.id,
         "examDate" = EXCLUDED."examDate",
         "timeLabel" = EXCLUDED."timeLabel",
         "priceGel" = EXCLUDED."priceGel",
         "fetchedAt" = EXCLUDED."fetchedAt"`,
      values,
    );

    copied += rows.length;
    offset += rows.length;
    console.log(`snapshots copied: ${copied}`);
    if (rows.length < BATCH) break;
  }
  return copied;
}

const source = new pg.Client({ connectionString: sourceUrl });
const target = new pg.Client({ connectionString: targetUrl });

await source.connect();
await target.connect();

try {
  const centers = await copyCenters(source, target);
  const sync = await copySyncState(source, target);
  await target.query('TRUNCATE "ExamSlotSnapshot"');
  const snapshots = await copySnapshots(source, target);
  console.log(JSON.stringify({ centers, syncState: sync, snapshots }, null, 2));
} finally {
  await source.end();
  await target.end();
}