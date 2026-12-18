/** Prava question-bank.sqlite → our LicenseCategory (Open SA–style set, 2026.08). */
export const PRAVA_LICENSE_TYPE_ID = {
  B: 1,
  B1: 2,
  A: 3,
  A1: 4,
  C: 6,
  C1: 7,
  D: 8,
  D1: 9,
  T: 10,
  S: 11,
  TRAM: 12,
  MIL: 13,
  AM: 14,
};

/** Default question limits aligned with sa.gov.ge summaries (bootstrap targets). */
export const PRAVA_DEFAULT_LIMIT = {
  B: 898,
  A: 864,
  AM: 328,
  C: 1073,
  C1: 1085,
  D: 966,
  D1: 983,
  T: 1021,
  S: 1021,
  TRAM: 859,
  MIL: 1236,
};

export function resolvePravaTypeId(license) {
  const id = PRAVA_LICENSE_TYPE_ID[license];
  if (!id) {
    throw new Error(`No Prava license_type_id for ${license}`);
  }
  return id;
}