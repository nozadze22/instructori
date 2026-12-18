import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import {
  defaultLocale,
  defaultTimeZone,
  isAppLocale,
  type AppLocale,
} from "./config";
import { getMessageFallback, onIntlError } from "./get-message-fallback";
import { mergeI18nMessages } from "./merge-messages";
import kaMessages from "../../messages/ka.json";
import ruMessages from "../../messages/ru.json";

const localeMessages: Record<Exclude<AppLocale, "ka">, Record<string, unknown>> =
  {
    ru: ruMessages as Record<string, unknown>,
  };

function messagesForLocale(locale: AppLocale) {
  if (locale === "ka") {
    return kaMessages;
  }
  return mergeI18nMessages(
    kaMessages as Record<string, unknown>,
    localeMessages[locale],
  );
}

export default getRequestConfig(async () => {
  const store = await cookies();
  const fromCookie = store.get("NEXT_LOCALE")?.value;
  const locale: AppLocale = isAppLocale(fromCookie) ? fromCookie : defaultLocale;

  const messages = messagesForLocale(locale);

  return {
    locale,
    messages,
    timeZone: defaultTimeZone,
    getMessageFallback,
    onError: onIntlError,
  };
});