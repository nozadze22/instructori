import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  getPublishedQuiz,
  getQuizAnswerKey,
  getQuizAttempt,
  getQuizAttemptResult,
  getQuizStudentState,
  listMyQuizAttempts,
  listPublishedQuizzes,
  saveQuizAnswer,
  startQuizAttempt,
  submitQuizAttempt,
  type PlayerAttempt,
} from "@/features/quizzes/api/quizzes";
import { humanizeApiError } from "@/lib/api-errors";

export function usePublishedQuizzes() {
  return useQuery({
    queryKey: ["quizzes", "published"],
    queryFn: listPublishedQuizzes,
  });
}

export function usePublishedQuiz(slug: string) {
  return useQuery({
    queryKey: ["quizzes", "published", slug],
    queryFn: () => getPublishedQuiz(slug),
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

export function useQuizAttemptResult(attemptId: string) {
  return useQuery({
    queryKey: ["quizzes", "attempts", attemptId, "result"],
    queryFn: () => getQuizAttemptResult(attemptId),
    enabled: Boolean(attemptId),
  });
}

export function useMyQuizAttempts(enabled = true) {
  return useQuery({
    queryKey: ["quizzes", "my-attempts"],
    queryFn: listMyQuizAttempts,
    enabled,
  });
}

export function useQuizStudentState(enabled = true) {
  return useQuery({
    queryKey: ["quizzes", "student-state"],
    queryFn: getQuizStudentState,
    enabled,
    staleTime: 30_000,
  });
}

export function useQuizAnswerKey(slug: string, enabled = true) {
  return useQuery({
    queryKey: ["quizzes", "answer-key", slug],
    queryFn: () => getQuizAnswerKey(slug),
    enabled: enabled && Boolean(slug),
  });
}

export function useStartQuizAttempt() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (quizId: string) => startQuizAttempt(quizId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["quizzes", "my-attempts"] });
      void queryClient.invalidateQueries({ queryKey: ["quizzes", "student-state"] });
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
    }) => saveQuizAnswer(attemptId, questionId, selectedOptionId),
    onMutate: async ({ questionId, selectedOptionId }) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<PlayerAttempt>(queryKey);

      if (previous) {
        const questions = previous.questions.map((question) =>
          question.questionId === questionId
            ? { ...question, selectedOptionId }
            : question,
        );
        queryClient.setQueryData<PlayerAttempt>(queryKey, {
          ...previous,
          questions,
          answeredCount: questions.filter((question) => question.selectedOptionId)
            .length,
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
    onSuccess: (data, variables) => {
      queryClient.setQueryData<PlayerAttempt>(queryKey, (current) => {
        if (!current) return data;

        const questions = current.questions.map((question) => {
          if (question.questionId !== variables.questionId) return question;
          // Keep a newer optimistic pick if the user already changed again.
          if (
            question.selectedOptionId &&
            question.selectedOptionId !== variables.selectedOptionId
          ) {
            return question;
          }
          return {
            ...question,
            selectedOptionId: variables.selectedOptionId,
          };
        });

        return {
          ...current,
          quizId: data.quizId,
          quizTitle: data.quizTitle,
          quizSlug: data.quizSlug,
          status: data.status,
          total: data.total,
          questions,
          answeredCount: questions.filter((question) => question.selectedOptionId)
            .length,
        };
      });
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
      void queryClient.invalidateQueries({ queryKey: ["quizzes", "my-attempts"] });
      void queryClient.invalidateQueries({ queryKey: ["quizzes", "student-state"] });
      void queryClient.invalidateQueries({
        queryKey: ["quizzes", "attempts", attemptId],
      });
      toast.success("ტესტი დასრულდა");
    },
    onError: (error) => toast.error(humanizeApiError(error)),
  });
}
