import { keepPreviousData, useQuery } from "@tanstack/react-query";

import {
  fetchTheoryBankQuestions,
  fetchTheoryBankSummary,
  fetchTheoryBankTopics,
  type TheoryBankQuery,
} from "@/features/theory/api/theory-bank";
import type { LicenseCategoryId } from "@/features/quizzes/license-category";

export function theoryBankQuestionsQueryKey(query: TheoryBankQuery) {
  return ["theory-bank", "questions", query] as const;
}

export function useTheoryBankSummary(
  license: LicenseCategoryId,
  enabled = true,
) {
  return useQuery({
    queryKey: ["theory-bank", "summary", license],
    queryFn: () => fetchTheoryBankSummary(license),
    enabled,
  });
}

export function useTheoryBankTopics(license: LicenseCategoryId, enabled = true) {
  return useQuery({
    queryKey: ["theory-bank", "topics", license],
    queryFn: () => fetchTheoryBankTopics(license),
    enabled,
  });
}

export function useTheoryBankQuestions(
  query: TheoryBankQuery,
  enabled = true,
) {
  return useQuery({
    queryKey: theoryBankQuestionsQueryKey(query),
    queryFn: () => fetchTheoryBankQuestions(query),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}