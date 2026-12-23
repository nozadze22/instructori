export type ExamBookingCenterDefault = {
  id: string;
  saCenterId: number;
  nameKa: string;
  examRegionId: string | null;
};

export type PracticalExamCategory = {
  code: number;
  id: string;
  nameKa: string;
  nameRu: string;
  stage: 'yard' | 'city';
};

/** Seeded locally. IDs match SA practical booking centers. */
export const DEFAULT_EXAM_BOOKING_CENTERS: ExamBookingCenterDefault[] = [
  { id: 'kutaisi', saCenterId: 2, nameKa: 'ქუთაისი', examRegionId: 'kutaisi' },
  { id: 'batumi', saCenterId: 3, nameKa: 'ბათუმი', examRegionId: 'batumi' },
  { id: 'telavi', saCenterId: 4, nameKa: 'თელავი', examRegionId: 'telavi' },
  { id: 'akhaltsikhe', saCenterId: 5, nameKa: 'ახალციხე', examRegionId: 'akhaltsikhe' },
  { id: 'zugdidi', saCenterId: 6, nameKa: 'ზუგდიდი', examRegionId: 'zugdidi' },
  { id: 'gori', saCenterId: 7, nameKa: 'გორი', examRegionId: 'gori' },
  { id: 'poti', saCenterId: 8, nameKa: 'ფოთი', examRegionId: 'poti' },
  { id: 'ozurgeti', saCenterId: 9, nameKa: 'ოზურგეთი', examRegionId: 'ozurgeti' },
  { id: 'sachkhere', saCenterId: 10, nameKa: 'საჩხერე', examRegionId: 'sachkhere' },
  { id: 'ambrolauri', saCenterId: 11, nameKa: 'ამბროლაური', examRegionId: null },
  { id: 'akhalkalaki', saCenterId: 12, nameKa: 'ახალქალაქი', examRegionId: null },
  { id: 'rustavi', saCenterId: 15, nameKa: 'რუსთავი', examRegionId: 'rustavi' },
];

/**
 * CategoryCode values that currently return centers from the public booking API.
 * Code 4 = B automatic is confirmed by a captured SA categories response.
 * Other labels follow city coverage published by SA (B=10 cities, C/C1/D1=4, D=2).
 */
export const PRACTICAL_EXAM_CATEGORIES: PracticalExamCategory[] = [
  { code: 3, id: 'b-manual', nameKa: 'B მექანიკა', nameRu: 'B механика', stage: 'city' },
  { code: 4, id: 'b-auto', nameKa: 'B ავტომატიკა', nameRu: 'B автомат', stage: 'city' },
  { code: 6, id: 'c1', nameKa: 'C1', nameRu: 'C1', stage: 'city' },
  { code: 8, id: 'c', nameKa: 'C', nameRu: 'C', stage: 'city' },
  { code: 12, id: 'd1', nameKa: 'D1', nameRu: 'D1', stage: 'city' },
  { code: 7, id: 'd', nameKa: 'D', nameRu: 'D', stage: 'city' },
  { code: 10, id: 'ce', nameKa: 'CE / DE / C1E / D1E', nameRu: 'CE / DE / C1E / D1E', stage: 'city' },
  { code: 1, id: 'a', nameKa: 'A / A1 / A2 / B1', nameRu: 'A / A1 / A2 / B1', stage: 'yard' },
];

const B_CITY_IDS = [
  'kutaisi',
  'batumi',
  'telavi',
  'akhaltsikhe',
  'zugdidi',
  'gori',
  'poti',
  'ozurgeti',
  'sachkhere',
  'rustavi',
];
const FOUR_CITY_IDS = ['kutaisi', 'telavi', 'poti', 'rustavi'];
const TWO_CITY_IDS = ['kutaisi', 'rustavi'];
const A_CITY_IDS = [...B_CITY_IDS, 'ambrolauri', 'akhalkalaki'];

export function centerIdsForCategory(categoryCode: number): string[] {
  if (categoryCode === 1) return A_CITY_IDS;
  if (categoryCode === 3 || categoryCode === 4) return B_CITY_IDS;
  if (categoryCode === 6 || categoryCode === 8 || categoryCode === 12) {
    return FOUR_CITY_IDS;
  }
  if (categoryCode === 7 || categoryCode === 10) return TWO_CITY_IDS;
  return B_CITY_IDS;
}

export const PRACTICAL_EXAM_CATEGORY_CODES = PRACTICAL_EXAM_CATEGORIES.map(
  (item) => item.code,
);

export const EXAM_SLOT_SYNC_HOUR_TBILISI = 4;

export function nextExamSlotSyncAt(now = new Date()): Date {
  const next = new Date(now);
  // Asia/Tbilisi is UTC+4 all year, so 04:00 local is 00:00 UTC.
  next.setUTCHours(EXAM_SLOT_SYNC_HOUR_TBILISI - 4, 0, 0, 0);
  if (next.getTime() <= now.getTime()) {
    next.setUTCDate(next.getUTCDate() + 1);
  }
  return next;
}

export const OFFICIAL_PRACTICAL_BOOKING_URL =
  'https://exam-booking.sa.gov.ge/practical-exam';

export function findPracticalCategory(code: number) {
  return PRACTICAL_EXAM_CATEGORIES.find((item) => item.code === code) ?? null;
}
