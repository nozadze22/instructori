/**
 * Build sa-bank-b JSON for category B from tikets-driver-tickets.json shape.
 *
 *   node scripts/build-sa-bank-b-from-tikets.mjs
 *   node scripts/build-sa-bank-b-from-tikets.mjs --limit=898 --tickets=30
 *
 * Input default: scripts/.cache/tikets-driver-tickets.json
 * Output default: scripts/fixtures/sa-bank-b.generated.json
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const args = Object.fromEntries(
  process.argv.slice(2).map((arg) => {
    const [k, ...rest] = arg.replace(/^--/, '').split('=');
    return [k, rest.length ? rest.join('=') : true];
  }),
);

const limit = Math.max(1, Number(args.limit ?? 898) || 898);
const ticketCount = Math.max(1, Number(args.tickets ?? 30) || 30);
const inFile = path.resolve(
  String(args.in ?? path.join(__dirname, '.cache', 'tikets-driver-tickets.json')),
);
const outFile = path.resolve(
  String(
    args.out ?? path.join(__dirname, 'fixtures', 'sa-bank-b.generated.json'),
  ),
);
const imageBase =
  String(args['image-base'] ?? '').trim() ||
  'https://raw.githubusercontent.com/Apridonidze/driver-tickets/master/backend/data/tickets/';

const topicsPath = path.join(__dirname, 'topics-b-ka.json');

function mapQuestion(item) {
  const answers = Array.isArray(item.Answers) ? item.Answers : [];
  const correctIndex = answers.findIndex((row) => row.IsCorrect);
  if (correctIndex < 0) {
    throw new Error(`Question Id=${item.Id}: no correct answer`);
  }
  const options = answers.map((row) => String(row.Text ?? '').trim());
  if (options.length < 2 || options.length > 4) {
    throw new Error(
      `Question Id=${item.Id}: expected 2–4 options, got ${options.length}`,
    );
  }
  if (options.some((t) => !t)) {
    throw new Error(`Question Id=${item.Id}: empty option text`);
  }

  const imageName =
    item.Image && String(item.Image).trim()
      ? String(item.Image).trim()
      : null;
  const imageUrl = imageName
    ? new URL(imageName, imageBase.endsWith('/') ? imageBase : `${imageBase}/`)
        .href
    : null;

  return {
    sourceId: `b-${item.Id}`,
    prompt: String(item.Question ?? '').trim(),
    options,
    correctIndex,
    imageUrl,
    explanation:
      item.Description != null && String(item.Description).trim()
        ? String(item.Description).trim()
        : null,
  };
}

function chunkEvenly(items, buckets) {
  const n = items.length;
  const base = Math.floor(n / buckets);
  const extra = n % buckets;
  const result = [];
  let offset = 0;
  for (let b = 0; b < buckets; b += 1) {
    const size = base + (b < extra ? 1 : 0);
    result.push(items.slice(offset, offset + size));
    offset += size;
  }
  return result;
}

async function main() {
  const raw = JSON.parse(await readFile(inFile, 'utf8'));
  if (!Array.isArray(raw)) throw new Error('Input must be a JSON array');

  const sorted = [...raw].sort((a, b) => Number(a.Id) - Number(b.Id));
  const slice = sorted.slice(0, limit);
  if (slice.length < limit) {
    console.warn(
      `Warning: only ${slice.length} questions available (requested ${limit}).`,
    );
  }

  const topicTitles = JSON.parse(await readFile(topicsPath, 'utf8'));
  if (!Array.isArray(topicTitles) || topicTitles.length < ticketCount) {
    throw new Error(`topics-b-ka.json must have at least ${ticketCount} titles`);
  }

  const groups = chunkEvenly(slice, ticketCount);
  const tickets = groups.map((questions, index) => {
    const ticketNumber = index + 1;
    const title = topicTitles[index] ?? `ბილეთი №${ticketNumber}`;
    return {
      ticketNumber,
      title: `${ticketNumber}. ${title}`,
      description: null,
      questions: questions.map(mapQuestion),
    };
  });

  const bank = {
    licenseCategory: 'B',
    source: `Generated from tikets JSON (${path.basename(inFile)}), limit=${limit}, tickets=${ticketCount}. Verify against my.sa.gov.ge when possible.`,
    tickets: tickets.filter((t) => t.questions.length > 0),
  };

  await mkdir(path.dirname(outFile), { recursive: true });
  await writeFile(outFile, `${JSON.stringify(bank, null, 2)}\n`, 'utf8');

  const totalQ = bank.tickets.reduce((n, t) => n + t.questions.length, 0);
  console.log(
    `Wrote ${bank.tickets.length} tickets, ${totalQ} questions → ${outFile}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});