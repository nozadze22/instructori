import {
  DEFAULT_LICENSE_CATEGORY,
  type LicenseCategoryId,
} from "@/features/quizzes/license-category";
import { theoryApiRequest } from "@/lib/theory-api";

function withLicense(path: string, license: LicenseCategoryId) {
  const join = path.includes("?") ? "&" : "?";
  return `${path}${join}license=${encodeURIComponent(license)}`;
}

export type TheoryBankSummary = {
  licenseCategory: LicenseCategoryId;
  totalQuestions: number;
  ticketCount: number;
  perPage: number;
  pageCount: number;
};

export type TheoryBankTopic = {
  ticketNumber: number;
  title: string;
  description: string | null;
  questionCount: number;
};

export type TheoryBankQuestion = {
  id: string;
  sourceId: string | null;
  sortOrder: number;
  prompt: string;
  imageUrl: string | null;
  explanation: string | null;
  correctOptionId: string | null;
  ticketNumber: number;
  ticketTitle: string;
  options: { id: string; sortOrder: number; text: string }[];
};

export type TheoryBankPage = {
  licenseCategory: LicenseCategoryId;
  page: number;
  perPage: number;
  total: number;
  pageCount: number;
  random: boolean;
  items: TheoryBankQuestion[];
};

export function fetchTheoryBankSummary(
  license: LicenseCategoryId = DEFAULT_LICENSE_CATEGORY,
) {
  return theoryApiRequest<TheoryBankSummary>(
    withLicense("/public/theory-bank/summary", license),
  );
}

export function fetchTheoryBankTopics(
  license: LicenseCategoryId = DEFAULT_LICENSE_CATEGORY,
) {
  return theoryApiRequest<TheoryBankTopic[]>(
    withLicense("/public/theory-bank/topics", license),
  );
}

export type TheoryBankQuery = {
  license?: LicenseCategoryId;
  page?: number;
  perPage?: number;
  ticketNumber?: number | null;
  sourceId?: string;
  random?: boolean;
  /** Client-only: bust react-query cache when re-rolling random */
  cacheKey?: string;
};

export function fetchTheoryBankQuestions(query: TheoryBankQuery = {}) {
  const license = query.license ?? DEFAULT_LICENSE_CATEGORY;
  const params = new URLSearchParams({ license });
  if (query.page != null) params.set("page", String(query.page));
  if (query.perPage != null) params.set("perPage", String(query.perPage));
  if (query.ticketNumber != null)
    params.set("ticket", String(query.ticketNumber));
  if (query.sourceId?.trim()) params.set("sourceId", query.sourceId.trim());
  if (query.random) params.set("random", "true");
  return theoryApiRequest<TheoryBankPage>(
    `/public/theory-bank/questions?${params.toString()}`,
  );
}