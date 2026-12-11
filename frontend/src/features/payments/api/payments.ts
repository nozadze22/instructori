import { apiRequest } from "@/lib/api";

export type PlatformServiceCatalogItem = {
  id: string;
  name: string;
  slug: string;
  priceGel: number;
  discountPercent?: number | null;
  durationDays: number | null;
  description: string | null;
  isActive: boolean;
  sortOrder: number;
};

export type PaymentOffer = {
  serviceId: string;
  serviceSlug: string;
  serviceName: string;
  description: string | null;
  durationDays: number | null;
  catalogPriceGel: number;
  finalPriceGel: number;
  hasAccess: boolean;
  entitlementId: string | null;
  accessSource: "CATALOG" | "ENTITLEMENT" | null;
  onFreePackage?: boolean;
  purchaseBlockedReason?: "FREE_PACKAGE" | null;
};

export type CheckoutResponse = {
  orderId: string;
  redirectUrl: string;
  amountGel: number;
  serviceSlug: string;
  serviceName: string;
  provider?: "BOG" | "MOCK";
  mockCheckoutToken?: string;
  expiresAt?: string | null;
};

export type PaymentOrderRow = {
  id: string;
  amountGel: number;
  status: string;
  paidAt: string | null;
  createdAt: string;
  invoiceNumber?: string | null;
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

export async function startCheckout(
  serviceSlug: string,
  options?: { saveCardForSubscription?: boolean },
) {
  return apiRequest<CheckoutResponse>("/payments/checkout", {
    method: "POST",
    body: JSON.stringify({
      serviceSlug,
      saveCardForSubscription: options?.saveCardForSubscription ?? false,
    }),
  });
}

export type MyEntitlementStatus = "ACTIVE" | "SCHEDULED" | "EXPIRED";

export type MyEntitlement = {
  id: string;
  serviceName: string;
  serviceSlug: string;
  durationDays: number | null;
  startsAt: string;
  expiresAt: string | null;
  daysRemaining: number | null;
  unlimited: boolean;
  status: MyEntitlementStatus;
  source: "PAYMENT" | "ADMIN_GRANT";
  isFree: boolean;
};

export async function fetchMyEntitlements() {
  return apiRequest<{ items: MyEntitlement[] }>("/payments/entitlements/me");
}

export type PaymentInvoice = {
  id: string;
  invoiceNumber: string | null;
  amountGel: number;
  currency: string;
  serviceName: string | null;
  durationDays: number | null;
  paidAt: string | null;
  paymentProvider: "BOG" | "MOCK";
};

export type AdminPaymentInvoice = PaymentInvoice & {
  instructor: {
    id: string;
    fullName: string;
    email: string;
    avatarUrl?: string | null;
  };
};

export type PaginatedPaymentInvoices<T extends PaymentInvoice = PaymentInvoice> =
  {
    items: T[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };

export type PaymentInvoicePeriod = "all" | "7d" | "30d" | "older";

export type PaymentInvoiceSort = "paidAt" | "amountGel";

export type AdminInvoiceListParams = {
  page: number;
  pageSize: number;
  q?: string;
  instructorId?: string;
  period?: PaymentInvoicePeriod;
  amountMin?: number;
  amountMax?: number;
  sort?: PaymentInvoiceSort;
  order?: "asc" | "desc";
};

export type AdminInvoicesResponse = PaginatedPaymentInvoices<AdminPaymentInvoice> & {
  amountBounds: { min: number; max: number };
};

export type InvoiceInstructorOption = {
  id: string;
  fullName: string;
  email: string;
};

function appendInvoiceFilters(
  search: URLSearchParams,
  params: Omit<AdminInvoiceListParams, "page" | "pageSize">,
) {
  const q = params.q?.trim();
  if (q) search.set("q", q);
  if (params.instructorId) search.set("instructorId", params.instructorId);
  if (params.period && params.period !== "all") {
    search.set("period", params.period);
  }
  if (params.amountMin != null) {
    search.set("amountMin", String(params.amountMin));
  }
  if (params.amountMax != null) {
    search.set("amountMax", String(params.amountMax));
  }
  if (params.sort && params.sort !== "paidAt") {
    search.set("sort", params.sort);
  }
  if (params.order && params.order !== "desc") {
    search.set("order", params.order);
  }
}

function invoicesListQuery(
  page: number,
  pageSize: number,
  filters: Omit<AdminInvoiceListParams, "page" | "pageSize"> = {},
) {
  const search = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  });
  appendInvoiceFilters(search, filters);
  return search.toString();
}

export async function fetchMyInvoices(params: {
  page: number;
  pageSize: number;
}) {
  return apiRequest<PaginatedPaymentInvoices<PaymentInvoice>>(
    `/payments/invoices/me?${invoicesListQuery(params.page, params.pageSize)}`,
  );
}

export async function fetchAdminInvoices(params: AdminInvoiceListParams) {
  const { page, pageSize, ...filters } = params;
  return apiRequest<AdminInvoicesResponse>(
    `/payments/invoices?${invoicesListQuery(page, pageSize, filters)}`,
  );
}

export async function fetchInvoiceInstructorOptions() {
  return apiRequest<{ instructors: InvoiceInstructorOption[] }>(
    "/payments/invoices/instructor-options",
  );
}

export async function fetchMyPaymentOrders() {
  return apiRequest<PaymentOrderRow[]>("/payments/orders/me");
}

export async function fetchPaymentOrder(orderId: string) {
  return apiRequest<PaymentOrderRow & { failureReason?: string | null }>(
    `/payments/orders/${encodeURIComponent(orderId)}`,
  );
}

export type InstructorSubscriptionStatus =
  | "ACTIVE"
  | "CANCELLED"
  | "PAST_DUE";

export type InstructorSubscription = {
  id: string;
  status: InstructorSubscriptionStatus;
  renewPriceGel: number;
  currentPeriodEnd: string | null;
  nextChargeAt: string | null;
  cancelAtPeriodEnd: boolean;
  cancelledAt: string | null;
  consecutiveFailures: number;
  lastChargeError: string | null;
  service: {
    id: string;
    slug: string;
    name: string;
    durationDays: number | null;
  };
  paymentMethod: {
    id: string;
    last4: string | null;
    brand: string | null;
    revoked: boolean;
  } | null;
};

export async function fetchMySubscriptions() {
  return apiRequest<{
    items: InstructorSubscription[];
    subscriptionsEnabled: boolean;
  }>("/payments/subscriptions/me");
}

export async function cancelSubscription(
  id: string,
  options?: { immediate?: boolean },
) {
  return apiRequest<InstructorSubscription>(
    `/payments/subscriptions/${encodeURIComponent(id)}/cancel`,
    {
      method: "POST",
      body: JSON.stringify({ immediate: options?.immediate === true }),
    },
  );
}

export async function resumeSubscription(id: string) {
  return apiRequest<InstructorSubscription>(
    `/payments/subscriptions/${encodeURIComponent(id)}/resume`,
    { method: "POST", body: JSON.stringify({}) },
  );
}

export async function startChangeSubscriptionCard(id: string) {
  return apiRequest<{
    orderId: string;
    redirectUrl: string;
    amountGel: number;
  }>(`/payments/subscriptions/${encodeURIComponent(id)}/change-card`, {
    method: "POST",
    body: JSON.stringify({}),
  });
}