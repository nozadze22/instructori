import { apiRequest } from "@/lib/api";
import type { Role } from "@/features/auth/login/api/login";
import type { PathPoint, RouteAction } from "@/features/routes/lib/route-actions";

export type ExamCity = {
  id: string;
  name: string;
  lat: number;
  lng: number;
};

export type RouteVisibility = "SYSTEM" | "PRIVATE";

export type RouteStep = {
  id: string;
  routeId: string;
  order: number;
  lat: number;
  lng: number;
  action: RouteAction;
  distanceBeforeVoice: number;
  voiceText: string | null;
  i18n?: Record<string, { voiceText?: string }> | null;
  audioUrl: string | null;
  createdAt: string;
  updatedAt: string;
};

export type RouteCreatedBy = {
  id: string;
  fullName: string;
  email: string;
  role: Role;
};

export type Route = {
  id: string;
  title: string;
  description: string | null;
  city: string | null;
  sourceKey?: string | null;
  sourceUrl?: string | null;
  i18n?: Record<string, { title?: string; description?: string }> | null;
  path: PathPoint[] | [number, number][];
  visibility: RouteVisibility;
  isPublished: boolean;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  steps: RouteStep[];
  /** Present on catalog list responses (full steps omitted for speed). */
  stepsCount?: number;
  createdBy: RouteCreatedBy;
  isSaved: boolean;
};

export type RouteStepInput = {
  lat: number;
  lng: number;
  action: RouteAction;
  distanceBeforeVoice?: number;
  voiceText?: string;
  audioUrl?: string;
  order?: number;
};

export type CreateRouteInput = {
  title: string;
  description?: string;
  city?: string;
  visibility?: RouteVisibility;
  isPublished?: boolean;
  path?: PathPoint[];
  steps?: RouteStepInput[];
};

export type UpdateRouteInput = {
  title?: string;
  description?: string | null;
  city?: string | null;
  visibility?: RouteVisibility;
  isPublished?: boolean;
  path?: PathPoint[];
  steps?: RouteStepInput[];
};

export type NavigationTickInput = {
  lat: number;
  lng: number;
  speedKmh: number;
  distanceAlongMeters?: number;
  onRouteThresholdMeters?: number;
  movingSpeedThresholdKmh?: number;
  locale?: "ka" | "ru" | "tr";
};

export type NavigationTickResult = {
  status: "NO_ACTION" | "ACTIVE";
  reason: "NOT_MOVING" | "OFF_ROUTE" | null;
  isMoving: boolean;
  isOnRoute: boolean;
  speedKmh: number;
  distanceToRouteMeters: number;
  followCamera: boolean;
  speak: boolean;
  addPin: boolean;
  nextInstruction: {
    stepId: string;
    action: RouteAction;
    voiceText: string | null;
  } | null;
};

export type RoutesListFilter = "all" | "mine" | "system" | "saved";

export type RoutesQuery = {
  q?: string;
  filter?: RoutesListFilter;
  page?: number;
  pageSize?: number;
};

export type RoutesListResponse = {
  items: Route[];
  total: number;
  page: number;
  pageSize: number;
  counts: Record<RoutesListFilter, number>;
};

export async function getRoutes(
  params: RoutesQuery = {},
): Promise<RoutesListResponse> {
  const search = new URLSearchParams();
  if (params.q?.trim()) search.set("q", params.q.trim());
  if (params.filter && params.filter !== "all") {
    search.set("filter", params.filter);
  }
  if (params.page && params.page > 1) search.set("page", String(params.page));
  if (params.pageSize) search.set("pageSize", String(params.pageSize));
  const qs = search.toString();
  return apiRequest<RoutesListResponse>(`/routes${qs ? `?${qs}` : ""}`);
}

export type PublicRoutesQuery = {
  q?: string;
  city?: string;
  page?: number;
  pageSize?: number;
};

export type PublicRoutesResponse = {
  items: Route[];
  total: number;
  page: number;
  pageSize: number;
  cities: string[];
};

export async function getPublicRoutes(
  params: PublicRoutesQuery = {},
): Promise<PublicRoutesResponse> {
  const search = new URLSearchParams();
  if (params.q?.trim()) search.set("q", params.q.trim());
  if (params.city?.trim()) search.set("city", params.city.trim());
  search.set("page", String(Math.max(1, params.page ?? 1)));
  search.set("pageSize", String(Math.max(1, params.pageSize ?? 15)));
  const qs = search.toString();
  return apiRequest<PublicRoutesResponse>(
    `/public/routes${qs ? `?${qs}` : ""}`,
  );
}

export async function getPublicRoute(id: string): Promise<Route> {
  return apiRequest<Route>(`/public/routes/${id}`);
}

export async function getExamCities(): Promise<ExamCity[]> {
  return apiRequest<ExamCity[]>("/public/routes/cities");
}

export async function syncExamCatalog(): Promise<{
  ok: boolean;
  total: number;
  created: number;
  updated: number;
  scrapedSources: number;
}> {
  return apiRequest("/routes/sync-exam-catalog", {
    method: "POST",
  });
}

export async function getSavedRoutes(): Promise<Route[]> {
  return apiRequest<Route[]>("/routes/saved");
}

export async function getRoute(id: string): Promise<Route> {
  return apiRequest<Route>(`/routes/${id}`);
}

export async function createRoute(data: CreateRouteInput): Promise<Route> {
  return apiRequest<Route>("/routes", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateRoute(
  id: string,
  data: UpdateRouteInput,
): Promise<Route> {
  return apiRequest<Route>(`/routes/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteRoute(id: string): Promise<{ ok: boolean }> {
  return apiRequest<{ ok: boolean }>(`/routes/${id}`, {
    method: "DELETE",
  });
}

export async function saveRoute(id: string): Promise<Route> {
  return apiRequest<Route>(`/routes/${id}/save`, {
    method: "POST",
  });
}

export async function unsaveRoute(id: string): Promise<{ ok: boolean }> {
  return apiRequest<{ ok: boolean }>(`/routes/${id}/save`, {
    method: "DELETE",
  });
}

export async function postNavigationTick(
  id: string,
  data: NavigationTickInput,
): Promise<NavigationTickResult> {
  return apiRequest<NavigationTickResult>(`/routes/${id}/navigation/tick`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}
