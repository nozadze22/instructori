import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { toast } from "sonner";

import {
  deleteExamSlotWatch,
  getAdminExamSlotsStatus,
  getExamSlots,
  getExamSlotsMeta,
  getExamSlotsSummary,
  listExamSlotWatches,
  saveExamSlotWatches,
  syncExamSlotsAdmin,
  type ExamSlotDateGroup,
  type ExamSlotKind,
  type ExamSlotsList,
} from "@/features/exam-slots/api/exam-slots";
import { humanizeApiError } from "@/lib/api-errors";

const SLOT_REFRESH_MS = 20_000;

export function useExamSlotsMeta() {
  return useQuery({
    queryKey: ["exam-slots", "meta"],
    queryFn: getExamSlotsMeta,
    staleTime: 15_000,
    refetchInterval: SLOT_REFRESH_MS,
  });
}

export function useExamSlotsSummary(
  categoryCode: number,
  isFirstAttempt: boolean,
  kind: ExamSlotKind,
) {
  return useQuery({
    queryKey: ["exam-slots", "summary", categoryCode, isFirstAttempt, kind],
    queryFn: () => getExamSlotsSummary({ categoryCode, isFirstAttempt, kind }),
    placeholderData: keepPreviousData,
    staleTime: 15_000,
    refetchInterval: SLOT_REFRESH_MS,
  });
}

export const EXAM_SLOTS_PAGE_SIZE = 5;

export function useExamSlots(
  city: string | undefined,
  categoryCode: number,
  isFirstAttempt: boolean,
  kind: ExamSlotKind,
  enabled = true,
) {
  return useInfiniteQuery({
    queryKey: [
      "exam-slots",
      "list",
      city ?? "all",
      categoryCode,
      isFirstAttempt,
      kind,
    ],
    queryFn: ({ pageParam }) =>
      getExamSlots({
        city,
        categoryCode,
        isFirstAttempt,
        kind,
        page: pageParam,
        perPage: EXAM_SLOTS_PAGE_SIZE,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.page + 1 : undefined,
    placeholderData: keepPreviousData,
    staleTime: 15_000,
    refetchInterval: SLOT_REFRESH_MS,
    enabled,
  });
}

export function flattenExamSlotPages(
  data: InfiniteData<ExamSlotsList> | undefined,
): ExamSlotDateGroup[] {
  if (!data) return [];
  return data.pages.flatMap((page) => page.dates);
}

export function useExamSlotWatches(enabled: boolean) {
  return useQuery({
    queryKey: ["exam-slots", "watches"],
    queryFn: listExamSlotWatches,
    enabled,
  });
}

export function useSaveExamSlotWatch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: saveExamSlotWatches,
    onSuccess: (data) => {
      queryClient.setQueryData(["exam-slots", "watches"], data);
      toast.success("შეტყობინება ჩაირთო");
    },
    onError: (error) => toast.error(humanizeApiError(error)),
  });
}

export function useDeleteExamSlotWatch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteExamSlotWatch,
    onSuccess: (data) => {
      queryClient.setQueryData(["exam-slots", "watches"], data);
      toast.success("შეტყობინება გამოირთო");
    },
    onError: (error) => toast.error(humanizeApiError(error)),
  });
}

export function useAdminExamSlotsStatus() {
  return useQuery({
    queryKey: ["admin", "exam-slots"],
    queryFn: getAdminExamSlotsStatus,
    refetchInterval: (query) => (query.state.data?.running ? 3_000 : 15_000),
  });
}

export function useSyncExamSlotsAdmin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: syncExamSlotsAdmin,
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "exam-slots"] });
      void queryClient.invalidateQueries({ queryKey: ["exam-slots"] });
      toast.success(
        result.alreadyRunning
          ? "სინქი უკვე მიმდინარეობს"
          : "სრული სინქი დაიწყო",
      );
    },
    onError: (error) => toast.error(humanizeApiError(error)),
  });
}
