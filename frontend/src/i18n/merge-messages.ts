/** Shallow merge for top-level namespaces; one level deep for nested objects. */
export function mergeI18nMessages(
  base: Record<string, unknown>,
  patch: Record<string, unknown>,
): Record<string, unknown> {
  const out: Record<string, unknown> = { ...base };
  for (const key of Object.keys(patch)) {
    const baseVal = base[key];
    const patchVal = patch[key];
    if (
      patchVal &&
      typeof patchVal === "object" &&
      !Array.isArray(patchVal) &&
      baseVal &&
      typeof baseVal === "object" &&
      !Array.isArray(baseVal)
    ) {
      out[key] = {
        ...(baseVal as Record<string, unknown>),
        ...(patchVal as Record<string, unknown>),
      };
    } else {
      out[key] = patchVal;
    }
  }
  return out;
}