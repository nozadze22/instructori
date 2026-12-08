"use client";

import { useEffect, useState } from "react";

/**
 * Defers secondary network work until the browser is idle (or timeout).
 * Keeps first paint to critical queries like GET /auth/me.
 */
export function useRequestIdleReady(
  enabled: boolean,
  resetKey?: string,
  options?: { timeoutMs?: number; fallbackMs?: number },
) {
  const timeoutMs = options?.timeoutMs ?? 4_000;
  const fallbackMs = options?.fallbackMs ?? 2_000;
  const [ready, setReady] = useState(false);

  const [prevResetKey, setPrevResetKey] = useState(resetKey);
  if (resetKey !== prevResetKey) {
    setPrevResetKey(resetKey);
    setReady(false);
  }

  const [prevEnabled, setPrevEnabled] = useState(enabled);
  if (enabled !== prevEnabled) {
    setPrevEnabled(enabled);
    if (!enabled) {
      setReady(false);
    }
  }

  useEffect(() => {
    if (!enabled) return;
    if (ready) return;

    const markReady = () => setReady(true);

    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(markReady, { timeout: timeoutMs });
      return () => window.cancelIdleCallback(id);
    }
    const t = window.setTimeout(markReady, fallbackMs);
    return () => window.clearTimeout(t);
  }, [enabled, fallbackMs, ready, resetKey, timeoutMs]);

  return enabled && ready;
}