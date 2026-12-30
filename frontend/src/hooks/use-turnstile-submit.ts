"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";

import {
  TurnstileField,
  type TurnstileFieldHandle,
} from "@/components/turnstile-field";
import { useTurnstileSiteKey } from "@/hooks/use-turnstile-site-key";

const CAPTCHA_TOAST = "გთხოვთ, დაადასტუროთ, რომ რობოტი არ ხართ.";

export function useTurnstileSubmit() {
  const turnstileRef = useRef<TurnstileFieldHandle>(null);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const { siteKey, enabled, ready, testMode } = useTurnstileSiteKey();

  const captchaRequired = enabled;
  const submitBlocked =
    !ready || (captchaRequired && !turnstileToken);

  const ensureTurnstileToken = (): boolean => {
    if (submitBlocked) {
      toast.error(CAPTCHA_TOAST);
      return false;
    }
    return true;
  };

  const resetTurnstile = () => {
    turnstileRef.current?.reset();
  };

  const turnstileProps = {
    ref: turnstileRef,
    onTokenChange: setTurnstileToken,
    className: "py-1" as const,
    siteKey,
    enabled,
    ready,
    testMode,
  };

  return {
    TurnstileField,
    turnstileProps,
    turnstileToken,
    captchaRequired,
    submitBlocked,
    ensureTurnstileToken,
    resetTurnstile,
    clearTurnstileToken: () => setTurnstileToken(null),
  };
}
