import { apiRequest } from "@/lib/api";

export type PracticalExamCategory = {
  code: number;
  id: string;
  nameKa: string;
  nameRu: string;
  stage: "yard" | "city";
};

export type ExamSlotCenter = {
  id: string;
  name: string;
  saCenterId: number;
};

export type ExamSlotsMeta = {
  bookingUrl: string;
  lastSuccessAt: string | null;
  lastError: string | null;
  categories: PracticalExamCategory[];
  centers: ExamSlotCenter[];
};

export type ExamSlotKind = "all" | "scheduled" | "unscheduled";

export type ExamSlotsSummary = {
  categoryCode: number;
  isFirstAttempt: boolean;
  kind: ExamSlotKind;
  lastSuccessAt: string | null;
  bookingUrl: string;
  cities: Array<{ id: string; name: string; slotCount: number }>;
};

export type ExamSlotDateGroup = {
  date: string;
  slots: Array<{
    id: string;
    time: string;
    priceGel: number | null;
    cityId: string;
    cityName: string;
  }>;
};

export type ExamSlotsList = {
  category: PracticalExamCategory;
  isFirstAttempt: boolean;
  kind: ExamSlotKind;
  city: string | null;
  lastSuccessAt: string | null;
  bookingUrl: string;
  dates: ExamSlotDateGroup[];
  slotCount: number;
  page: number;
  perPage: number;
  totalDates: number;
  totalPages: number;
  hasMore: boolean;
};

export type ExamSlotWatch = {
  id: string;
  centerId: string;
  categoryCode: number;
  isFirstAttempt: boolean | null;
  center: { id: string; nameKa: string };
};

function toQuery(params: Record<string, string | number | boolean | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "") continue;
    search.set(key, String(value));
  }
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

/** Proxied to license microservice via Next `/api/license/*`. */
const LICENSE_API_PREFIX = "/license";

export function getExamSlotsMeta() {
  return apiRequest<ExamSlotsMeta>(`${LICENSE_API_PREFIX}/public/exam-slots/meta`);
}

export function getExamSlotsSummary(input: {
  categoryCode: number;
  isFirstAttempt: boolean;
  kind: ExamSlotKind;
}) {
  return apiRequest<ExamSlotsSummary>(
    `${LICENSE_API_PREFIX}/public/exam-slots/summary${toQuery(input)}`,
  );
}

export function getExamSlots(input: {
  city?: string;
  categoryCode: number;
  isFirstAttempt: boolean;
  kind: ExamSlotKind;
  page?: number;
  perPage?: number;
}) {
  return apiRequest<ExamSlotsList>(
    `${LICENSE_API_PREFIX}/public/exam-slots${toQuery(input)}`,
  );
}

export function listExamSlotWatches() {
  return apiRequest<ExamSlotWatch[]>("/exam-slot-watches");
}

export function saveExamSlotWatches(input: {
  centerIds: string[];
  categoryCode: number;
  isFirstAttempt?: boolean | null;
}) {
  return apiRequest<ExamSlotWatch[]>("/exam-slot-watches", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function deleteExamSlotWatch(input: {
  centerId: string;
  categoryCode: number;
}) {
  return apiRequest<ExamSlotWatch[]>("/exam-slot-watches", {
    method: "DELETE",
    body: JSON.stringify(input),
  });
}

export type AdminExamSlotsStatus = {
  running: boolean;
  interrupted: boolean;
  bookingUrl: string;
  lastStartedAt: string | null;
  lastFinishedAt: string | null;
  lastSuccessAt: string | null;
  nextSyncAt: string | null;
  lastError: string | null;
  baselineReady: boolean;
  slotCount: number;
  watchCount: number;
  centerCount: number;
  categories: Array<{
    code: number;
    nameKa: string;
    firstAttemptSlots: number;
    repeatAttemptSlots: number;
    slotCount: number;
  }>;
};

export function getAdminExamSlotsStatus() {
  return apiRequest<AdminExamSlotsStatus>("/admin/exam-slots");
}

export function syncExamSlotsAdmin() {
  return apiRequest<{ started: boolean; alreadyRunning: boolean }>(
    "/admin/exam-slots/sync",
    {
      method: "POST",
    },
  );
}
