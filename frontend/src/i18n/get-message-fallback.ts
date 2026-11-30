import kaMessages from "../../messages/ka.json";

/** Prefer Georgian copy over missing keys (HMR / partial locale files). */
export function getMessageFallback({
  namespace,
  key,
}: {
  error: unknown;
  namespace?: string;
  key: string;
}): string {
  if (!namespace) return key;
  const bucket = (kaMessages as Record<string, unknown>)[namespace];
  if (bucket && typeof bucket === "object" && !Array.isArray(bucket) && key in bucket) {
    const value = (bucket as Record<string, unknown>)[key];
    if (typeof value === "string") return value;
  }
  return namespace && key ? `${namespace}.${key}` : key;
}

export function onIntlError(error: { code: string }) {
  if (error.code === "MISSING_MESSAGE") return;
  if (process.env.NODE_ENV === "development") {
    console.error(error);
  }
}