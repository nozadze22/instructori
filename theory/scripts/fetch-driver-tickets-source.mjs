/**
 * Download public driver-tickets JSON (community mirror of SA-style items).
 * Output: scripts/.cache/tikets-driver-tickets.json
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(__dirname, '.cache');
const OUT_FILE = path.join(OUT_DIR, 'tikets-driver-tickets.json');
const SOURCE_URL =
  'https://raw.githubusercontent.com/Apridonidze/driver-tickets/master/backend/data/tikets.json';

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const response = await fetch(SOURCE_URL);
  if (!response.ok) {
    throw new Error(`Download failed: HTTP ${response.status}`);
  }
  const text = await response.text();
  const data = JSON.parse(text);
  if (!Array.isArray(data) || data.length < 100) {
    throw new Error(`Unexpected payload: expected array, got ${data?.length}`);
  }
  await writeFile(OUT_FILE, text, 'utf8');
  console.log(`Saved ${data.length} items → ${OUT_FILE}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});