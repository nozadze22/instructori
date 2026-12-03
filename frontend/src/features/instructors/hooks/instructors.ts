import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { toastApiError } from "@/lib/toast-api";

import { useGetMe } from "@/features/auth/login/hooks/login";
import {
  getInstructor,
  getInstructorConversationStatus,
  getInstructorMessages,
  getInstructors,
  getPublicInstructor,
  getPublicInstructorCatalogPreview,
  INSTRUCTOR_CATALOG_PREVIEW_LIMIT,
  acceptInstructorMessage,
  rejectInstructorMessage,
  sendInstructorMessage,
  type InstructorCatalogSort,
} from "@/features/instructors/api/instructors";
export function useInstructors(sort: InstructorCatalogSort = "rating") {
  return useQuery({
    queryKey: ["instructors", sort],
    queryFn: () => getInstructors(sort),
    retry: false,
  });
}

export function useInstructorCatalog(
  sort: InstructorCatalogSort = "rating",
) {
  const { data: me, isPending: isMePending, isFetched: isMeFetched } =
    useGetMe();
  const authSettled = isMeFetched;
  const fullAccess = Boolean(me);

  const previewQuery = useQuery({
    queryKey: [
      "instructors",
      "catalog-preview",
      INSTRUCTOR_CATALOG_PREVIEW_LIMIT,
      sort,
    ],
    queryFn: () =>
      getPublicInstructorCatalogPreview(
        INSTRUCTOR_CATALOG_PREVIEW_LIMIT,
        sort,
      ),
    enabled: authSettled && !fullAccess,
    staleTime: 60_000,
    retry: false,
  });

  const fullQuery = useQuery({
    queryKey: ["instructors", "full", sort],
    queryFn: () => getInstructors(sort),
    enabled: authSettled && fullAccess,
    retry: false,
  });

  const useFull = authSettled && fullAccess;

  return {
    isMeLoading: isMePending,
    fullAccess,
    instructors: useFull
      ? (fullQuery.data ?? [])
      : (previewQuery.data?.items ?? []),
    totalCount: useFull
      ? (fullQuery.data?.length ?? 0)
      : (previewQuery.data?.total ?? 0),
    previewLimit: useFull
      ? undefined
      : (previewQuery.data?.limit ?? INSTRUCTOR_CATALOG_PREVIEW_LIMIT),
    isLoading:
      !authSettled ||
      (useFull ? fullQuery.isLoading : previewQuery.isLoading),
    isError: useFull ? fullQuery.isError : previewQuery.isError,
    error: useFull ? fullQuery.error : previewQuery.error,
  };
}

export function useInstructor(id: string) {
  return useQuery({
    queryKey: ["instructors", id],
    queryFn: () => getInstructor(id),
    enabled: Boolean(id),
    retry: false,
  });
}

export function usePublicInstructor(id: string | null, open: boolean) {
  return useQuery({
    queryKey: ["public-instructor", id],
    queryFn: () => getPublicInstructor(id!),
    enabled: Boolean(id) && open,
    retry: false,
  });
}

export function useInstructorConversationStatus(
  instructorId: string,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: ["instructors", instructorId, "conversation-status"],
    queryFn: () => getInstructorConversationStatus(instructorId),
    enabled: options?.enabled ?? Boolean(instructorId),
    retry: false,
    refetchInterval: (query) =>
      query.state.data?.status === "PENDING" ? 4_000 : false,
  });
}

export function useSendInstructorMessage(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["instructors", id, "message"],
    mutationFn: (message: string) => sendInstructorMessage(id, message),
    onSuccess: () => {
      toast.success(
        "მოთხოვნა გაიგზავნა — ინსტრუქტორი დათანხმების შემდეგ გაიხსნება ჩატი.",
      );
      void queryClient.invalidateQueries({
        queryKey: ["instructors", id, "conversation-status"],
      });
    },
    onError: (error: Error) => {
      toastApiError(error, "შეტყობინება ვერ გაიგზავნა.");
    },
  });
}

export function useInstructorMessages() {
  return useQuery({
    queryKey: ["instructor-messages"],
    queryFn: getInstructorMessages,
    retry: false,
  });
}

export function useAcceptInstructorMessage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["instructor-messages", "accept"],
    mutationFn: (id: string) => acceptInstructorMessage(id),
    onSuccess: () => {
      toast.success("მოთხოვნა დამტკიცდა — გაიხსნა ჩატი (სტუდენტად არ ითვლება).");
      void queryClient.invalidateQueries({ queryKey: ["instructor-messages"] });
      void queryClient.invalidateQueries({ queryKey: ["notifications"] });
      void queryClient.invalidateQueries({ queryKey: ["instructors"] });
      void queryClient.invalidateQueries({ queryKey: ["chat", "conversations"] });
    },
    onError: (error: Error) => {
      toastApiError(error, "მოთხოვნა ვერ დამტკიცდა.");
    },
  });
}

export function useRejectInstructorMessage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["instructor-messages", "reject"],
    mutationFn: (id: string) => rejectInstructorMessage(id),
    onSuccess: () => {
      toast.success("მოთხოვნა უარყოფილია.");
      void queryClient.invalidateQueries({ queryKey: ["instructor-messages"] });
      void queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
    onError: (error: Error) => {
      toastApiError(error, "მოთხოვნა ვერ უარყოფილ იქნა.");
    },
  });
}
