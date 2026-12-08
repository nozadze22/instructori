import { apiRequest } from "@/lib/api";

export type BankDemoSessionStatus =
  | "OPEN"
  | "DEMO_SUCCESS"
  | "DEMO_FAILURE"
  | "EXPIRED";

export type BankDemoSession = {
  id: string;
  serviceName: string;
  serviceSlug: string;
  priceGel: number;
  durationDays: number | null;
  status: BankDemoSessionStatus;
  expiresAt: string;
  completedAt: string | null;
  createdAt: string;
  isDemo: true;
  orderReference: string;
};

export type PlatformServiceCatalogItem = {
  id: string;
  name: string;
  slug: string;
  priceGel: number;
  durationDays: number | null;
  description: string | null;
  isActive: boolean;
  sortOrder: number;
};

export async function fetchBankDemoEligibility() {
  return apiRequest<{ eligible: boolean; bankDemoAccessEnabled: boolean }>(
    "/bank-demo/eligibility",
    { method: "GET" },
  );
}

export async function fetchPlatformServiceCatalog() {
  return apiRequest<PlatformServiceCatalogItem[]>("/public/platform-services", {
    method: "GET",
  });
}

export async function createBankDemoSession(serviceSlug: string) {
  return apiRequest<{
    session: BankDemoSession;
    completionToken: string;
    checkoutPath: string;
    paymentPath: string;
  }>("/bank-demo/sessions", {
    method: "POST",
    body: JSON.stringify({ serviceSlug }),
  });
}

export async function fetchBankDemoSession(sessionId: string) {
  return apiRequest<{ session: BankDemoSession }>(
    `/bank-demo/sessions/${sessionId}`,
    { method: "GET" },
  );
}

export async function fetchBankDemoPaymentSession(sessionId: string) {
  return apiRequest<{ session: BankDemoSession; completionToken: string }>(
    `/bank-demo/sessions/${sessionId}/payment`,
    { method: "GET" },
  );
}

export async function completeBankDemoSession(
  sessionId: string,
  data: { outcome: "success" | "failure"; completionToken: string },
) {
  return apiRequest<{
    ok: true;
    status: BankDemoSessionStatus;
    resultPath: string;
  }>(`/bank-demo/sessions/${sessionId}/complete`, {
    method: "POST",
    body: JSON.stringify({
      outcome: data.outcome,
      completionToken: data.completionToken,
    }),
  });
}