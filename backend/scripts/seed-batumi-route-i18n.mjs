import 'dotenv/config';

/**
 * Fill Route.i18n and RouteStep.i18n for Batumi official routes (batumi-1/2/3).
 *
 *   pnpm seed:batumi-i18n
 *   pnpm seed:batumi-i18n -- --dry-run
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PrismaNeon } from '@prisma/adapter-neon';
import {
  BATUMI_MANUAL_STEP_I18N,
  BATUMI_ROUTE_I18N,
  voiceFromKindAllLocales,
} from './simulatori-voice-text-locales.mjs';
import { voiceFromKind } from './simulatori-voice-text.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '../data/simulatori');

const BATUMI_KEYS = ['batumi-1', 'batumi-2', 'batumi-3'];

function parseArgs(argv) {
  return {
    dryRun: argv.includes('--dry-run'),
  };
}

function haversineMeters(a, b) {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

function loadSimulatoriEvents(sourceKey) {
  const file = join(DATA_DIR, `${sourceKey}.json`);
  const payload = JSON.parse(readFileSync(file, 'utf8'));
  const events =
    payload.events ??
    payload.steps ??
    payload.commands ??
    payload.voiceCommands ??
    [];
  if (!Array.isArray(events)) return [];
  return events
    .filter((e) => e && typeof e.lat === 'number' && typeof e.lng === 'number')
    .map((e) => ({
      lat: e.lat,
      lng: e.lng,
      kind: e.kind ?? null,
      distanceAlongRoute: e.distanceAlongRoute ?? 0,
    }))
    .sort((a, b) => a.distanceAlongRoute - b.distanceAlongRoute);
}

function matchEventForStep(step, events) {
  let best = null;
  let bestDist = Infinity;
  for (const event of events) {
    const dist = haversineMeters(step, event);
    if (dist < bestDist) {
      bestDist = dist;
      best = event;
    }
  }
  if (!best || bestDist > 120) return null;
  return best;
}

function stepI18nFromKind(kind) {
  if (!kind) return null;
  return voiceFromKindAllLocales(kind);
}

function stepI18nFromGeorgianVoice(voiceText, events) {
  const key = String(voiceText ?? '').trim();
  if (!key) return null;
  const manual = BATUMI_MANUAL_STEP_I18N[key];
  if (manual) return manual;
  for (const event of events) {
    if (!event.kind) continue;
    const ka = voiceFromKind(event.kind);
    if (ka && ka.trim() === key) {
      return voiceFromKindAllLocales(event.kind);
    }
  }
  return null;
}

function buildStepI18n(step, events) {
  const event = matchEventForStep(step, events);
  if (event?.kind) {
    const fromKind = stepI18nFromKind(event.kind);
    if (fromKind && Object.keys(fromKind).length) return fromKind;
  }
  const fromVoice = stepI18nFromGeorgianVoice(step.voiceText, events);
  if (fromVoice) return fromVoice;
  return {};
}

async function loadPrisma() {
  const candidates = [
    new URL('../dist/src/generated/prisma/client.js', import.meta.url).href,
    new URL('../src/generated/prisma/client.ts', import.meta.url).href,
    '@prisma/client',
  ];
  for (const href of candidates) {
    try {
      return await import(href);
    } catch {
      // next
    }
  }
  throw new Error('Prisma client not found. Run: pnpm prisma:generate');
}

async function main() {
  const args = parseArgs(process.argv);
  if (!process.env.DATABASE_URL?.trim()) {
    throw new Error('DATABASE_URL is required');
  }

  const { assertNotProductionDatabase } = await import('./lib/db-environment.mjs');
  assertNotProductionDatabase(process.env.DATABASE_URL, 'seed-batumi-route-i18n');

  const { PrismaClient } = await loadPrisma();
  const adapter = new PrismaNeon({ connectionString: process.env.DATABASE_URL });
  const prisma = new PrismaClient({ adapter });

  for (const sourceKey of BATUMI_KEYS) {
    const route = await prisma.route.findUnique({
      where: { sourceKey },
      include: { steps: { orderBy: { order: 'asc' } } },
    });
    if (!route) {
      console.warn(`Skip ${sourceKey}: not found in DB`);
      continue;
    }

    const routeI18n = BATUMI_ROUTE_I18N[sourceKey];
    if (!routeI18n) {
      console.warn(`Skip ${sourceKey}: no route metadata`);
      continue;
    }

    const events = loadSimulatoriEvents(sourceKey);
    let stepsUpdated = 0;

    for (const step of route.steps) {
      const i18n = buildStepI18n(step, events);
      if (!Object.keys(i18n).length) {
        console.warn(
          `  step order=${step.order}: no i18n (voice=${step.voiceText?.slice(0, 40) ?? '—'})`,
        );
        continue;
      }
      stepsUpdated += 1;
      if (!args.dryRun) {
        await prisma.routeStep.update({
          where: { id: step.id },
          data: { i18n },
        });
      }
    }

    console.log(
      `${args.dryRun ? '[dry-run] ' : ''}${sourceKey}: route i18n + ${stepsUpdated}/${route.steps.length} steps`,
    );

    if (!args.dryRun) {
      await prisma.route.update({
        where: { id: route.id },
        data: { i18n: routeI18n },
      });
    }
  }

  await prisma.$disconnect();
  console.log('\nDone.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});