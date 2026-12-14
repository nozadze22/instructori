export const LICENSE_STORAGE_KEY = "theory-license-category";

export const LICENSE_CATEGORY_IDS = [
  "AM",
  "A",
  "B",
  "C",
  "C1",
  "D",
  "D1",
  "T",
  "TRAM",
  "MIL",
] as const;

export type LicenseCategoryId = (typeof LICENSE_CATEGORY_IDS)[number];

export const DEFAULT_LICENSE_CATEGORY: LicenseCategoryId = "B";

export function parseLicenseCategoryId(
  raw: string | null | undefined,
  fallback: LicenseCategoryId = DEFAULT_LICENSE_CATEGORY,
): LicenseCategoryId {
  if (!raw) return fallback;
  const normalized = raw.trim().toUpperCase();
  if (
    (LICENSE_CATEGORY_IDS as readonly string[]).includes(normalized)
  ) {
    return normalized as LicenseCategoryId;
  }
  return fallback;
}

export function readStoredLicenseCategory(): LicenseCategoryId {
  if (typeof window === "undefined") return DEFAULT_LICENSE_CATEGORY;
  try {
    return parseLicenseCategoryId(
      window.localStorage.getItem(LICENSE_STORAGE_KEY),
    );
  } catch {
    return DEFAULT_LICENSE_CATEGORY;
  }
}

export function storeLicenseCategory(license: LicenseCategoryId) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LICENSE_STORAGE_KEY, license);
  } catch {
    /* ignore */
  }
}
