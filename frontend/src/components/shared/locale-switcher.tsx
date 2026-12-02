"use client";

import { Check, Globe } from "lucide-react";
import { Loading } from "@/components/shared/loading";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState, useTransition } from "react";

import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useBatumiLocaleAccess } from "@/hooks/use-batumi-locale-access";
import {
  defaultLocale,
  LOCALE_COOKIE,
  type AppLocale,
} from "@/i18n/config";
import { cn } from "@/lib/utils";

const FLAGS: Record<AppLocale, string> = {
  ka: "🇬🇪",
  ru: "🇷🇺",
};

const SHORT: Record<AppLocale, string> = {
  ka: "KA",
  ru: "RU",
};

function setLocaleCookie(locale: AppLocale) {
  const maxAge = 60 * 60 * 24 * 365;
  document.cookie = `${LOCALE_COOKIE}=${locale};path=/;max-age=${maxAge};samesite=lax`;
}

/** Drops RU cookie when profile city is not Batumi (pilot scope). */
export function BatumiLocaleGuard() {
  const locale = useLocale() as AppLocale;
  const router = useRouter();
  const { allowed, ready } = useBatumiLocaleAccess();
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!ready || pending || allowed || locale !== "ru") return;
    setLocaleCookie(defaultLocale);
    startTransition(() => {
      router.refresh();
    });
  }, [allowed, locale, pending, ready, router]);

  return null;
}

export function LocaleSwitcher({ className }: { className?: string }) {
  const locale = useLocale() as AppLocale;
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const t = useTranslations("locale");
  const { allowed, ready } = useBatumiLocaleAccess();

  const options: AppLocale[] = [defaultLocale, "ru"];

  if (!ready || !allowed) {
    return null;
  }

  function switchTo(next: AppLocale) {
    if (next === locale || pending) return;
    setLocaleCookie(next);
    setOpen(false);
    startTransition(() => {
      router.refresh();
    });
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        type="button"
        disabled={pending}
        aria-label={t("ariaLabel")}
        title={t("triggerHint")}
        className={cn(
          "inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/10 bg-surface-low/50 px-2.5 text-sm font-medium text-foreground outline-none transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-wait disabled:opacity-60",
          className,
        )}
      >
        {pending ? (
          <Loading size={16} />
        ) : (
          <Globe className="size-4 shrink-0 text-primary" aria-hidden />
        )}
        <span className="text-xs font-bold tracking-wide text-muted-foreground">
          {SHORT[locale]}
        </span>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-[min(100vw-2rem,13rem)] border-white/12 bg-surface-lowest p-1.5 shadow-xl ring-white/10"
      >
        <PopoverHeader className="px-2 pb-1 pt-0.5">
          <PopoverTitle className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            {t("title")}
          </PopoverTitle>
        </PopoverHeader>
        <ul className="flex flex-col gap-0.5" role="listbox" aria-label={t("ariaLabel")}>
          {options.map((code) => {
            const active = locale === code;
            return (
              <li key={code}>
                <button
                  type="button"
                  role="option"
                  aria-selected={active}
                  disabled={pending}
                  className={cn(
                    "flex w-full cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-50",
                    active
                      ? "bg-primary/15 font-semibold text-primary"
                      : "text-foreground hover:bg-white/8",
                  )}
                  onClick={() => switchTo(code)}
                >
                  <span className="text-base leading-none" aria-hidden>
                    {FLAGS[code]}
                  </span>
                  <span className="min-w-0 flex-1">{t(code)}</span>
                  {active ? (
                    <Check className="size-4 shrink-0 text-primary" aria-hidden />
                  ) : (
                    <span className="size-4 shrink-0" aria-hidden />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </PopoverContent>
    </Popover>
  );
}