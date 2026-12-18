/**
 * Download Prava open question bank (Service Agency–aligned mirror).
 * Output: scripts/.cache/prava-question-bank.sqlite
 *
 * Source: https://github.com/trongio/Prava-App (public/question-bank-*.sqlite)
 * Verify against my.sa.gov.ge when possible.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(__dirname, ".cache");
const OUT_FILE = path.join(OUT_DIR, "prava-question-bank.sqlite");
const SOURCE_URL =
  "https://raw.githubusercontent.com/trongio/Prava-App/main/public/question-bank-2026-08.sqlite";

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const response = await fetch(SOURCE_URL);
  if (!response.ok) {
    throw new Error(`Download failed: HTTP ${response.status}`);
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length < 500_000) {
    throw new Error(`Unexpected payload size: ${buffer.length}`);
  }
  await writeFile(OUT_FILE, buffer);
  console.log(`Saved ${buffer.length} bytes → ${OUT_FILE}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});