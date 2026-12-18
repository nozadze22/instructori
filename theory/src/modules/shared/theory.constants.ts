import { LicenseCategory } from '@prisma/client';

export const QUESTION_OPTION_COUNT = 4;
export const TICKET_NUMBER_MIN = 1;
/** თეორიის ბანკი შეიძლება იყოს 50+ ბილეტი (B ~1083 კითხვა). */
export const TICKET_NUMBER_MAX = 500;

export const DEFAULT_EXAM_QUESTION_COUNT = 30;
export const DEFAULT_EXAM_MAX_ERRORS = 5;
export const DEFAULT_EXAM_TIME_LIMIT_SECONDS = 1800;

export const EXAM_TITLE = 'თეორიის გამოცდა';
export const EXAM_SLUG = 'exam';

export const DEFAULT_LICENSE_CATEGORY = LicenseCategory.B;

/** სააგენტოს ოფიციალური წესები კატეგორიის მიხედვით. */
export const LICENSE_EXAM_RULES: Record<
  LicenseCategory,
  {
    label: string;
    shortLabel: string;
    questionCount: number;
    maxErrors: number;
    timeLimitSeconds: number;
    /** UI picker — B და მოტო ჯგუფი (A) ჩართულია, სხვა კატეგორიები თანდათან. */
    enabledByDefault: boolean;
  }
> = {
  [LicenseCategory.AM]: {
    label: 'AM',
    shortLabel: 'AM',
    questionCount: 20,
    maxErrors: 2,
    timeLimitSeconds: 1200,
    enabledByDefault: true,
  },
  [LicenseCategory.A]: {
    label: 'AM, A, A1',
    shortLabel: 'A',
    questionCount: 30,
    maxErrors: 3,
    timeLimitSeconds: 1800,
    enabledByDefault: true,
  },
  [LicenseCategory.B]: {
    label: 'B, B1',
    shortLabel: 'B',
    questionCount: 30,
    maxErrors: 5,
    timeLimitSeconds: 1800,
    enabledByDefault: true,
  },
  [LicenseCategory.C]: {
    label: 'C, C1',
    shortLabel: 'C',
    questionCount: 40,
    maxErrors: 4,
    timeLimitSeconds: 2400,
    enabledByDefault: true,
  },
  [LicenseCategory.C1]: {
    label: 'C1',
    shortLabel: 'C1',
    questionCount: 35,
    maxErrors: 3,
    timeLimitSeconds: 2100,
    enabledByDefault: true,
  },
  [LicenseCategory.D]: {
    label: 'D, D1',
    shortLabel: 'D',
    questionCount: 40,
    maxErrors: 4,
    timeLimitSeconds: 2400,
    enabledByDefault: true,
  },
  [LicenseCategory.D1]: {
    label: 'D1',
    shortLabel: 'D1',
    questionCount: 35,
    maxErrors: 3,
    timeLimitSeconds: 2100,
    enabledByDefault: true,
  },
  [LicenseCategory.T]: {
    label: 'T, S',
    shortLabel: 'T',
    questionCount: 30,
    maxErrors: 3,
    timeLimitSeconds: 1800,
    enabledByDefault: true,
  },
  [LicenseCategory.S]: {
    label: 'S',
    shortLabel: 'S',
    questionCount: 30,
    maxErrors: 3,
    timeLimitSeconds: 1800,
    enabledByDefault: true,
  },
  [LicenseCategory.TRAM]: {
    label: 'ტრამვაი',
    shortLabel: 'ტრამვაი',
    questionCount: 30,
    maxErrors: 3,
    timeLimitSeconds: 1800,
    enabledByDefault: true,
  },
  [LicenseCategory.MIL]: {
    label: 'სამხედრო (B+C1)',
    shortLabel: 'სამხედრო',
    questionCount: 30,
    maxErrors: 3,
    timeLimitSeconds: 1800,
    enabledByDefault: true,
  },
};

export const LICENSE_CATEGORY_VALUES = Object.values(
  LicenseCategory,
) as LicenseCategory[];
