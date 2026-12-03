import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  addAdminQuestion,
  archiveAdminQuiz,
  createAdminQuiz,
  deleteAdminQuestion,
  deleteAdminQuiz,
  getAdminQuiz,
  listAdminQuizzes,
  publishAdminQuiz,
  removeAdminQuestionImage,
  setAdminCorrectOption,
  updateAdminQuestion,
  updateAdminQuiz,
  uploadAdminQuestionImage,
  type QuestionPayload,
} from "@/features/admin/api/admin-quizzes";
import { humanizeApiError } from "@/lib/api-errors";

function invalidateQuizzes(queryClient: ReturnType<typeof useQueryClient>) {
  void queryClient.invalidateQueries({ queryKey: ["admin", "quizzes"] });
  void queryClient.invalidateQueries({ queryKey: ["quizzes"] });
}

export function useAdminQuizzes() {
  return useQuery({
    queryKey: ["admin", "quizzes"],
    queryFn: listAdminQuizzes,
  });
}

export function useAdminQuiz(id: string) {
  return useQuery({
    queryKey: ["admin", "quizzes", id],
    queryFn: () => getAdminQuiz(id),
    enabled: Boolean(id),
  });
}

export function useCreateAdminQuiz() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createAdminQuiz,
    onSuccess: () => {
      invalidateQuizzes(queryClient);
      toast.success("ვიქტორინა შეიქმნა");
    },
    onError: (error) => toast.error(humanizeApiError(error)),
  });
}

export function useUpdateAdminQuiz(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (
      data: Partial<{ title: string; description: string | null; slug: string }>,
    ) => updateAdminQuiz(id, data),
    onSuccess: () => {
      invalidateQuizzes(queryClient);
      void queryClient.invalidateQueries({ queryKey: ["admin", "quizzes", id] });
      toast.success("შეინახა");
    },
    onError: (error) => toast.error(humanizeApiError(error)),
  });
}

export function usePublishAdminQuiz(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => publishAdminQuiz(id),
    onSuccess: () => {
      invalidateQuizzes(queryClient);
      void queryClient.invalidateQueries({ queryKey: ["admin", "quizzes", id] });
      toast.success("გამოქვეყნდა");
    },
    onError: (error) => toast.error(humanizeApiError(error)),
  });
}

export function useArchiveAdminQuiz(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => archiveAdminQuiz(id),
    onSuccess: () => {
      invalidateQuizzes(queryClient);
      void queryClient.invalidateQueries({ queryKey: ["admin", "quizzes", id] });
      toast.success("დაარქივდა");
    },
    onError: (error) => toast.error(humanizeApiError(error)),
  });
}

export function useDeleteAdminQuiz() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteAdminQuiz(id),
    onSuccess: (_data, id) => {
      invalidateQuizzes(queryClient);
      queryClient.removeQueries({ queryKey: ["admin", "quizzes", id] });
      toast.success("ვიქტორინა წაიშალა");
    },
    onError: (error) => toast.error(humanizeApiError(error)),
  });
}

export function useAddAdminQuestion(quizId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: QuestionPayload) => addAdminQuestion(quizId, data),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["admin", "quizzes", quizId],
      });
      toast.success("კითხვა დაემატა");
    },
    onError: (error) => toast.error(humanizeApiError(error)),
  });
}

export function useUpdateAdminQuestion(quizId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      questionId,
      data,
    }: {
      questionId: string;
      data: Partial<QuestionPayload>;
    }) => updateAdminQuestion(quizId, questionId, data),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["admin", "quizzes", quizId],
      });
      toast.success("კითხვა განახლდა");
    },
    onError: (error) => toast.error(humanizeApiError(error)),
  });
}

export function useDeleteAdminQuestion(quizId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (questionId: string) =>
      deleteAdminQuestion(quizId, questionId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["admin", "quizzes", quizId],
      });
      toast.success("კითხვა წაიშალა");
    },
    onError: (error) => toast.error(humanizeApiError(error)),
  });
}

export function useSetAdminCorrectOption(quizId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      questionId,
      optionId,
    }: {
      questionId: string;
      optionId: string;
    }) => setAdminCorrectOption(quizId, questionId, optionId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["admin", "quizzes", quizId],
      });
    },
    onError: (error) => toast.error(humanizeApiError(error)),
  });
}

export function useUploadAdminQuestionImage(quizId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      questionId,
      file,
    }: {
      questionId: string;
      file: File;
    }) => uploadAdminQuestionImage(quizId, questionId, file),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["admin", "quizzes", quizId],
      });
      toast.success("სურათი აიტვირთა");
    },
    onError: (error) => toast.error(humanizeApiError(error)),
  });
}

export function useRemoveAdminQuestionImage(quizId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (questionId: string) =>
      removeAdminQuestionImage(quizId, questionId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["admin", "quizzes", quizId],
      });
    },
    onError: (error) => toast.error(humanizeApiError(error)),
  });
}
