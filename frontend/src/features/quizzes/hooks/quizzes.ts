import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { toast } from "sonner";

import {
  getPracticeQuiz,
  getPublishedQuiz,
  getQuizAnswerKey,
  getQuizAttempt,
  getQuizAttemptResult,
  getQuizStudentState,
  abandonQuizExamAttempt,
  listLicenseCategories,
  listMyQuizAttempts,
  listPracticeQuizzes,
  listPublishedQuizzes,
  saveQuizAnswer,
  startQuizAttempt,
  submitQuizAttempt,
  type AttemptResult,
  type AttemptResultItem,
  type PlayerAttempt,
} from "@/features/quizzes/api/quizzes";
import {
  DEFAULT_LICENSE_CATEGORY,
  type LicenseCategoryId,
} from "@/features/quizzes/license-category";
import { humanizeApiError } from "@/lib/api-errors";

export function useLicenseCategories(enabled = true) {
  return useQuery({
    queryKey: ["quizzes", "license-categories"],
    queryFn: listLicenseCategories,
    enabled,
    staleTime: 60_000,
  });
}

export function usePublishedQuizzes(
  license: LicenseCategoryId = DEFAULT_LICENSE_CATEGORY,
  page = 1,
  enabled = true,
  perPage?: number,
  q?: string,
) {
  const trimmedQ = q?.trim() ?? "";
  return useQuery({
    queryKey: [
      "quizzes",
      "published",
      license,
      page,
      perPage ?? "default",
      trimmedQ,
    ],
    queryFn: () =>
      listPublishedQuizzes(license, page, perPage, trimmedQ || undefined),
    enabled,
  });
}

export function usePracticeQuizzes(enabled = true) {
  return useQuery({
    queryKey: ["quizzes", "practice"],
    queryFn: listPracticeQuizzes,
    enabled,
  });
}

export function usePublishedQuiz(
  slug: string,
  license: LicenseCategoryId = DEFAULT_LICENSE_CATEGORY,
) {
  return useQuery({
    queryKey: ["quizzes", "published", license, slug],
    queryFn: () => getPublishedQuiz(slug, license),
    enabled: Boolean(slug),
  });
}

export function usePracticeQuiz(slug: string) {
  return useQuery({
    queryKey: ["quizzes", "practice", slug],
    queryFn: () => getPracticeQuiz(slug),
    enabled: Boolean(slug),
  });
}

export function useQuizAttempt(attemptId: string) {
  return useQuery({
    queryKey: ["quizzes", "attempts", attemptId],
    queryFn: () => getQuizAttempt(attemptId),
    enabled: Boolean(attemptId),
  });
}

export const QUIZ_RESULT_PAGE_SIZE = 10;

export function useQuizAttemptResult(attemptId: string) {
  return useQuery({
    queryKey: ["quizzes", "attempts", attemptId, "result"],
    queryFn: () => getQuizAttemptResult(attemptId),
    enabled: Boolean(attemptId),
  });
}

export function useQuizAttemptResultInfinite(
  attemptId: string,
  perPage = QUIZ_RESULT_PAGE_SIZE,
) {
  return useInfiniteQuery({
    queryKey: ["quizzes", "attempts", attemptId, "result", "infinite", perPage],
    queryFn: ({ pageParam }) =>
      getQuizAttemptResult(attemptId, { page: pageParam, perPage }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const page = lastPage.page ?? 1;
      const pageCount = lastPage.pageCount ?? 1;
      return page < pageCount ? page + 1 : undefined;
    },
    enabled: Boolean(attemptId),
  });
}

export function flattenQuizResultPages(
  data: InfiniteData<AttemptResult> | undefined,
): AttemptResultItem[] {
  if (!data) return [];
  return data.pages.flatMap((page) => page.items);
}

export function useMyQuizAttempts(
  enabled = true,
  license?: LicenseCategoryId,
) {
  return useQuery({
    queryKey: ["quizzes", "my-attempts", license ?? "all"],
    queryFn: () => listMyQuizAttempts(license),
    enabled,
  });
}

export function useQuizStudentState(
  enabled = true,
  license: LicenseCategoryId = DEFAULT_LICENSE_CATEGORY,
) {
  return useQuery({
    queryKey: ["quizzes", "exam-state", license],
    queryFn: () => getQuizStudentState(license),
    enabled,
    staleTime: 30_000,
  });
}

export function useQuizAnswerKey(
  slug: string,
  enabled = true,
  practice = false,
  license: LicenseCategoryId = DEFAULT_LICENSE_CATEGORY,
) {
  return useQuery({
    queryKey: [
      "quizzes",
      "answer-key",
      slug,
      practice ? "practice" : "theory",
      license,
    ],
    queryFn: () => getQuizAnswerKey(slug, practice, license),
    enabled: enabled && Boolean(slug),
  });
}

export function useAbandonQuizExam() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (license: LicenseCategoryId = DEFAULT_LICENSE_CATEGORY) =>
      abandonQuizExamAttempt(license),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["quizzes", "exam-state"],
      });
    },
    onError: (error) => toast.error(humanizeApiError(error)),
  });
}

export function useStartQuizAttempt() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (
      input?:
        | string
        | {
            quizId?: string;
            license?: LicenseCategoryId;
          },
    ) => {
      if (typeof input === "string") {
        return startQuizAttempt(input);
      }
      return startQuizAttempt(
        input?.quizId,
        input?.license ?? DEFAULT_LICENSE_CATEGORY,
      );
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["quizzes", "my-attempts"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["quizzes", "exam-state"],
      });
    },
    onError: (error) => toast.error(humanizeApiError(error)),
  });
}

export function useSaveQuizAnswer(attemptId: string) {
  const queryClient = useQueryClient();
  const queryKey = ["quizzes", "attempts", attemptId] as const;

  return useMutation({
    mutationFn: ({
      questionId,
      selectedOptionId,
    }: {
      questionId: string;
      selectedOptionId: string;
    }) => {
      const cached = queryClient.getQueryData<PlayerAttempt>(queryKey);
      const existing = cached?.questions.find(
        (question) => question.questionId === questionId,
      );
      if (existing?.selectedOptionId) {
        if (existing.selectedOptionId === selectedOptionId && cached) {
          return Promise.resolve(cached);
        }
        return Promise.reject(
          new Error("ამ კითხვაზე პასუხი უკვე დაფიქსირებულია"),
        );
      }
      return saveQuizAnswer(attemptId, questionId, selectedOptionId);
    },
    networkMode: "always",
    onMutate: ({ questionId, selectedOptionId }) => {
      void queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<PlayerAttempt>(queryKey);

      if (previous) {
        const target = previous.questions.find(
          (question) => question.questionId === questionId,
        );
        if (target?.selectedOptionId) {
          return { previous };
        }
        const questions = previous.questions.map((question) =>
          question.questionId === questionId
            ? { ...question, selectedOptionId }
            : question,
        );
        queryClient.setQueryData<PlayerAttempt>(queryKey, {
          ...previous,
          questions,
          answeredCount: questions.filter(
            (question) => question.selectedOptionId,
          ).length,
        });
      }

      return { previous };
    },
    onError: (error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKey, context.previous);
      }
      toast.error(humanizeApiError(error));
    },
    onSuccess: (data) => {
      queryClient.setQueryData<PlayerAttempt>(queryKey, data);
    },
  });
}

export function useSubmitQuizAttempt(attemptId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => submitQuizAttempt(attemptId),
    onSuccess: (data) => {
      queryClient.setQueryData(
        ["quizzes", "attempts", attemptId, "result"],
        data,
      );
      void queryClient.invalidateQueries({
        queryKey: ["quizzes", "attempts", attemptId, "result"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["quizzes", "my-attempts"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["quizzes", "exam-state"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["quizzes", "attempts", attemptId],
      });
      toast.success("ტესტი დასრულდა");
    },
    onError: (error) => toast.error(humanizeApiError(error)),
  });
}
