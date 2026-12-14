import { ConfigService } from '@nestjs/config';
import { LicenseCategory } from '@prisma/client';
import {
  DEFAULT_EXAM_MAX_ERRORS,
  DEFAULT_EXAM_QUESTION_COUNT,
  DEFAULT_EXAM_TIME_LIMIT_SECONDS,
  DEFAULT_LICENSE_CATEGORY,
  LICENSE_CATEGORY_VALUES,
  LICENSE_EXAM_RULES,
} from './theory.constants';

export type ExamRuntimeConfig = {
  questionCount: number;
  maxErrors: number;
  timeLimitSeconds: number;
};

export function parseLicenseCategory(
  raw: string | undefined | null,
  fallback: LicenseCategory = DEFAULT_LICENSE_CATEGORY,
): LicenseCategory {
  if (!raw) return fallback;
  const normalized = raw.trim().toUpperCase();
  if (LICENSE_CATEGORY_VALUES.includes(normalized as LicenseCategory)) {
    return normalized as LicenseCategory;
  }
  return fallback;
}

export function readExamConfig(
  config: ConfigService,
  licenseCategory: LicenseCategory = DEFAULT_LICENSE_CATEGORY,
): ExamRuntimeConfig {
  const rules = LICENSE_EXAM_RULES[licenseCategory];

  // Global env overrides still apply as absolute overrides (legacy / ops).
  const envQuestionCount = config.get<string>('EXAM_QUESTION_COUNT');
  const envMaxErrors = config.get<string>('EXAM_MAX_ERRORS');
  const envTimeLimit = config.get<string>('EXAM_TIME_LIMIT_SECONDS');

  return {
    questionCount: envQuestionCount
      ? parsePositiveInt(envQuestionCount, rules.questionCount)
      : rules.questionCount,
    maxErrors: envMaxErrors
      ? parsePositiveInt(envMaxErrors, rules.maxErrors)
      : rules.maxErrors,
    timeLimitSeconds: envTimeLimit
      ? parsePositiveInt(envTimeLimit, rules.timeLimitSeconds)
      : rules.timeLimitSeconds,
  };
}

/** Fallback when no license is known (should be rare). */
export function readDefaultExamConfig(config: ConfigService): ExamRuntimeConfig {
  return readExamConfig(config, DEFAULT_LICENSE_CATEGORY);
}

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 1) return fallback;
  return Math.floor(value);
}
