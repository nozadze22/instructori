import type { BankDemoSession } from "@/features/bank-demo/api/bank-demo";

const STORAGE_KEY = "bankDemo.activePackage";

export type DemoActivePackage = Pick<
  BankDemoSession,
  | "id"
  | "serviceName"
  | "serviceSlug"
  | "priceGel"
  | "durationDays"
  | "orderReference"
  | "completedAt"
> & {
  activatedAt: string;
  isDemo: true;
};

export function saveDemoActivePackage(session: BankDemoSession) {
  if (typeof window === "undefined") return;
  const payload: DemoActivePackage = {
    id: session.id,
    serviceName: session.serviceName,
    serviceSlug: session.serviceSlug,
    priceGel: session.priceGel,
    durationDays: session.durationDays,
    orderReference: session.orderReference,
    completedAt: session.completedAt,
    activatedAt: new Date().toISOString(),
    isDemo: true,
  };
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

export function readDemoActivePackage(): DemoActivePackage | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as DemoActivePackage;
  } catch {
    return null;
  }
}

export function clearDemoActivePackage() {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(STORAGE_KEY);
}