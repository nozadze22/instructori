"use client";

import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";

import { getMessageFallback, onIntlError } from "@/i18n/get-message-fallback";
import { defaultTimeZone, type AppLocale } from "@/i18n/config";

type IntlClientProviderProps = {
  locale: AppLocale;
  messages: Record<string, unknown>;
  children: ReactNode;
};

export function IntlClientProvider({
  locale,
  messages,
  children,
}: IntlClientProviderProps) {
  return (
    <NextIntlClientProvider
      locale={locale}
      messages={messages}
      timeZone={defaultTimeZone}
      getMessageFallback={getMessageFallback}
      onError={onIntlError}
    >
      {children}
    </NextIntlClientProvider>
  );
}