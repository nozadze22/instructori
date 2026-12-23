/**
 * Build sa-bank JSON for a license category from Prava question-bank.sqlite.
 *
 *   node scripts/build-sa-bank-from-prava.mjs --license=A
 *   node scripts/build-sa-bank-from-prava.mjs --license=AM --tickets=20
 *
 * Input default: scripts/.cache/prava-question-bank.sqlite
 * Output default: scripts/fixtures/sa-bank-<license>.generated.json
 */
import { DatabaseSync } from "node:sqlite";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  PRAVA_DEFAULT_LIMIT,
  resolvePravaTypeId,
} from "./prava-license-map.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const args = Object.fromEntries(
  process.argv.slice(2).map((arg) => {
    const [k, ...rest] = arg.replace(/^--/, "").split("=");
    return [k, rest.length ? rest.join("=") : true];
  }),
);

const license = String(args.license ?? "A").trim().toUpperCase();
const SUPPORTED = [
  "A",
  "AM",
  "B",
  "C",
  "C1",
  "D",
  "D1",
  "T",
  "S",
  "TRAM",
  "MIL",
];
if (!SUPPORTED.includes(license)) {
  throw new Error(`Unsupported --license=${license} (use ${SUPPORTED.join(", ")})`);
}

const limitDefault = PRAVA_DEFAULT_LIMIT[license] ?? 864;
const limit = Math.max(1, Number(args.limit ?? limitDefault) || limitDefault);
const ticketCount = Math.max(1, Number(args.tickets ?? 30) || 30);
const inFile = path.resolve(
  String(
    args.in ?? path.join(__dirname, ".cache", "prava-question-bank.sqlite"),
  ),
);
const outFile = path.resolve(
  String(
    args.out ??
      path.join(__dirname, "fixtures", `sa-bank-${license.toLowerCase()}.generated.json`),
  ),
);
const imageBase =
  String(args["image-base"] ?? "").trim() ||
  "https://raw.githubusercontent.com/trongio/Prava-App/main/public/images/ticket_images_webp/";

function topicsFileForLicense(lic) {
  if (lic === "A" || lic === "AM") return "topics-a-ka.json";
  if (lic === "C" || lic === "C1") return "topics-c-ka.json";
  if (lic === "D" || lic === "D1") return "topics-d-ka.json";
  if (lic === "T" || lic === "S") return "topics-t-ka.json";
  if (lic === "TRAM") return "topics-tram-ka.json";
  if (lic === "MIL") return "topics-mil-ka.json";
  return "topics-b-ka.json";
}

const topicsPath = path.join(__dirname, topicsFileForLicense(license));

function chunkEvenly(items, buckets) {
  const base = Math.floor(items.length / buckets);
  const extra = items.length % buckets;
  const result = [];
  let offset = 0;
  for (let b = 0; b < buckets; b += 1) {
    const size = base + (b < extra ? 1 : 0);
    result.push(items.slice(offset, offset + size));
    offset += size;
  }
  return result;
}

function mapRow(row, answers) {
  const options = answers.map((a) => String(a.text ?? "").trim());
  const correctIndex = answers.findIndex((a) => a.is_correct);
  if (correctIndex < 0) {
    throw new Error(`Question id=${row.id}: no correct answer`);
  }
  if (options.length < 2 || options.length > 4) {
    throw new Error(
      `Question id=${row.id}: expected 2–4 options, got ${options.length}`,
    );
  }
  const imageField =
    row.image != null ? String(row.image).trim() : "";
  const imageCustom =
    row.image_custom != null ? String(row.image_custom).trim() : "";
  let imageName = imageField || null;
  if (!imageName && imageCustom) {
    imageName =
      /^[a-f0-9]{32}\.webp$/i.test(imageCustom)
        ? `${row.id}.webp`
        : imageCustom;
  }
  const imageUrl = imageName
    ? new URL(imageName, imageBase.endsWith("/") ? imageBase : `${imageBase}/`)
        .href
    : null;
  const explanation =
    row.full_description != null && String(row.full_description).trim()
      ? String(row.full_description).trim()
      : row.description != null && String(row.description).trim()
        ? String(row.description).trim()
        : null;

  return {
    sourceId: `${license.toLowerCase()}-prava-${row.id}`,
    prompt: String(row.question ?? "").trim(),
    options,
    correctIndex,
    imageUrl,
    explanation,
  };
}

async function main() {
  const typeId = resolvePravaTypeId(license);
  const db = new DatabaseSync(inFile);

  const rows = db
    .prepare(
      `SELECT q.id, q.question, q.description, q.full_description, q.image, q.image_custom
       FROM questions q
       INNER JOIN license_type_question ltq ON ltq.question_id = q.id
       WHERE ltq.license_type_id = ? AND q.is_active = 1
       ORDER BY q.id ASC`,
    )
    .all(typeId);

  if (rows.length < limit) {
    console.warn(
      `Warning: only ${rows.length} questions for ${license} (requested ${limit}).`,
    );
  }

  const slice = rows.slice(0, limit);
  const topicTitles = JSON.parse(await readFile(topicsPath, "utf8"));
  if (!Array.isArray(topicTitles) || topicTitles.length < ticketCount) {
    throw new Error(`${path.basename(topicsPath)} needs >= ${ticketCount} titles`);
  }

  const answerStmt = db.prepare(
    `SELECT text, is_correct FROM answers WHERE question_id = ? ORDER BY position ASC`,
  );

  const questions = [];
  for (const row of slice) {
    const answers = answerStmt.all(row.id);
    questions.push(mapRow(row, answers));
  }

  const groups = chunkEvenly(questions, ticketCount);
  const tickets = groups.map((qs, index) => {
    const ticketNumber = index + 1;
    const title = topicTitles[index] ?? `ბილეთი №${ticketNumber}`;
    return {
      ticketNumber,
      title: `${ticketNumber}. ${title}`,
      description: null,
      questions: qs,
    };
  });

  const bank = {
    licenseCategory: license,
    source: `Prava question-bank.sqlite (${path.basename(inFile)}), license_type_id=${typeId}, limit=${limit}, tickets=${ticketCount}. Verify against my.sa.gov.ge.`,
    tickets: tickets.filter((t) => t.questions.length > 0),
  };

  await mkdir(path.dirname(outFile), { recursive: true });
  await writeFile(outFile, `${JSON.stringify(bank, null, 2)}\n`, "utf8");

  const totalQ = bank.tickets.reduce((n, t) => n + t.questions.length, 0);
  console.log(
    `Wrote ${bank.tickets.length} tickets, ${totalQ} questions → ${outFile}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});