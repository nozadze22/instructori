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
  "S",
  "TRAM",
  "MIL",
] as const;

export type LicenseCategoryId = (typeof LICENSE_CATEGORY_IDS)[number];

/** @deprecated გამოიყენე LicenseCategoryId grouped exam-ისთვის */
export type MotorcycleExamVariant = "AM" | "A";

export const DEFAULT_LICENSE_CATEGORY: LicenseCategoryId = "B";

/** Picker-ში ქვეჯგუფები ძირითად კატეგორიაზეა (A, C, …). */
const LICENSE_PICKER_MERGED_INTO: Partial<
  Record<LicenseCategoryId, LicenseCategoryId>
> = {
  AM: "A",
  C1: "C",
  D1: "D",
  S: "T",
};

export const LICENSE_PICKER_CATEGORY_IDS = LICENSE_CATEGORY_IDS.filter(
  (id) => !(id in LICENSE_PICKER_MERGED_INTO),
);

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

/** კატალოგი / სწავლა — ქვეჯგუფი მთავარ კატეგორიაზე. */
export function normalizeStudyLicense(
  license: LicenseCategoryId,
): LicenseCategoryId {
  return LICENSE_PICKER_MERGED_INTO[license] ?? license;
}

export function isGroupedStudyLicense(license: LicenseCategoryId): boolean {
  return license === "A" || license === "C" || license === "D" || license === "T";
}

export function defaultGroupedExamSubLicense(
  studyLicense: LicenseCategoryId,
): LicenseCategoryId {
  if (studyLicense === "A") return "A";
  if (studyLicense === "C") return "C";
  if (studyLicense === "D") return "D";
  if (studyLicense === "T") return "T";
  return studyLicense;
}

export function parseGroupedExamSubLicense(
  studyLicense: LicenseCategoryId,
  raw: string | null | undefined,
): LicenseCategoryId {
  const sub = raw?.trim().toUpperCase();
  if (studyLicense === "A") {
    return sub === "AM" ? "AM" : "A";
  }
  if (studyLicense === "C") {
    return sub === "C1" ? "C1" : "C";
  }
  if (studyLicense === "D") {
    return sub === "D1" ? "D1" : "D";
  }
  if (studyLicense === "T") {
    return sub === "S" ? "S" : "T";
  }
  return studyLicense;
}

export function resolveExamLicense(
  studyLicense: LicenseCategoryId,
  examSubLicense: LicenseCategoryId,
): LicenseCategoryId {
  if (studyLicense === "A") {
    return examSubLicense === "AM" ? "AM" : "A";
  }
  if (studyLicense === "C") {
    return examSubLicense === "C1" ? "C1" : "C";
  }
  if (studyLicense === "D") {
    return examSubLicense === "D1" ? "D1" : "D";
  }
  if (studyLicense === "T") {
    return examSubLicense === "S" ? "S" : "T";
  }
  return studyLicense;
}

/** URL `examLicense` — მხოლოდ თუ ნაგულისხმევისგან განსხვავებულია. */
export function groupedExamSubLicenseForUrl(
  studyLicense: LicenseCategoryId,
  examSubLicense: LicenseCategoryId,
): LicenseCategoryId | null {
  if (!isGroupedStudyLicense(studyLicense)) return null;
  const def = defaultGroupedExamSubLicense(studyLicense);
  return examSubLicense === def ? null : examSubLicense;
}

/** @deprecated */
export function isMotorcycleStudyLicense(license: LicenseCategoryId): boolean {
  return license === "A";
}

/** @deprecated */
export function parseMotorcycleExamVariant(
  raw: string | null | undefined,
): MotorcycleExamVariant {
  return raw?.trim().toUpperCase() === "AM" ? "AM" : "A";
}

/** Picker-ის აიკონი — ქვეჯგუფი მთავრის აიკონს იზიარებს. */
export function licenseCategoryIconId(
  id: LicenseCategoryId,
): LicenseCategoryId {
  const merged = LICENSE_PICKER_MERGED_INTO[id];
  if (merged) return merged;
  return id;
}

/** API-ს ჩამორჩენილი enabled — ბანკი რომ არსებობს, ჩართული კატეგორიები არჩევადია. */
export function isLicenseCategorySelectable(
  row: Pick<
    { id: LicenseCategoryId; enabled: boolean; questionCount?: number },
    "id" | "enabled" | "questionCount"
  >,
): boolean {
  if (row.enabled) return true;
  const withBankBoost = ["A", "B", "C", "D", "T", "TRAM", "MIL"] as const;
  if (
    (withBankBoost as readonly string[]).includes(row.id) &&
    (row.questionCount ?? 0) > 0
  ) {
    return true;
  }
  return false;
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