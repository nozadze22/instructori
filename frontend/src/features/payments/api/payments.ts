import { apiRequest } from "@/lib/api";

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

export type PaymentOffer = {
  serviceId: string;
  serviceSlug: string;
  serviceName: string;
  durationDays: number | null;
  catalogPriceGel: number;
  finalPriceGel: number;
  hasAccess: boolean;
  entitlementId: string | null;
  accessSource: "CATALOG" | "ENTITLEMENT" | null;
};

export type CheckoutResponse = {
  orderId: string;
  redirectUrl: string;
  amountGel: number;
  serviceSlug: string;
  serviceName: string;
};

export type PaymentOrderRow = {
  id: string;
  amountGel: number;
  status: string;
  paidAt: string | null;
  createdAt: string;
  service: { slug: string; name: string; durationDays: number | null };
  purchasedServiceName?: string | null;
  purchasedPriceGel?: number | null;
  purchasedDurationDays?: number | null;
};

export async function fetchPlatformServiceCatalog() {
  return apiRequest<PlatformServiceCatalogItem[]>("/public/platform-services", {
    method: "GET",
  });
}

export async function fetchPaymentOffer(serviceSlug: string) {
  return apiRequest<PaymentOffer>(
    `/payments/offers/${encodeURIComponent(serviceSlug)}`,
  );
}

export async function startCheckout(serviceSlug: string) {
  return apiRequest<CheckoutResponse>("/payments/checkout", {
    method: "POST",
    body: JSON.stringify({ serviceSlug }),
  });
}

export async function fetchMyPaymentOrders() {
  return apiRequest<PaymentOrderRow[]>("/payments/orders/me");
}

export async function fetchPaymentOrder(orderId: string) {
  return apiRequest<PaymentOrderRow & { failureReason?: string | null }>(
    `/payments/orders/${encodeURIComponent(orderId)}`,
  );
}