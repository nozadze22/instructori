"use client";

import { useEffect, useState } from "react";

import {
  INSTRUCTOREBI_TURNSTILE_SITE_KEY,
  isTurnstileTestModeForKey,
  TURNSTILE_SITE_KEY,
} from "@/lib/turnstile";

function instructorebiTurnstileFallback(): string {
  if (typeof window === "undefined") return "";
  const host = window.location.hostname.toLowerCase();
  if (host === "www.instructorebi.com" || host === "instructorebi.com") {
    return INSTRUCTOREBI_TURNSTILE_SITE_KEY;
  }
  return "";
}

type TurnstileSiteKeyState = {
  siteKey: string;
  /** True when a site key is configured (build-time or runtime). */
  enabled: boolean;
  /** False until build key or `/api/config/turnstile` response is known. */
  ready: boolean;
  testMode: boolean;
};

export function useTurnstileSiteKey(): TurnstileSiteKeyState {
  const [runtimeKey, setRuntimeKey] = useState<string | null>(null);
  const [runtimeReady, setRuntimeReady] = useState(
    () => TURNSTILE_SITE_KEY.length > 0,
  );

  useEffect(() => {
    if (TURNSTILE_SITE_KEY.length > 0) {
      return;
    }

    let cancelled = false;
    fetch("/api/config/turnstile", { cache: "no-store" })
      .then((res) => res.json())
      .then((data: { siteKey?: string }) => {
        if (cancelled) return;
        setRuntimeKey(typeof data.siteKey === "string" ? data.siteKey.trim() : "");
      })
      .catch(() => {
        if (!cancelled) setRuntimeKey("");
      })
      .finally(() => {
        if (!cancelled) setRuntimeReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const siteKey =
    TURNSTILE_SITE_KEY || runtimeKey || instructorebiTurnstileFallback() || "";
  const ready = runtimeReady;

  return {
    siteKey,
    enabled: siteKey.length > 0,
    ready,
    testMode: isTurnstileTestModeForKey(siteKey),
  };
}