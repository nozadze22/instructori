"use client";

import { useTranslations } from "next-intl";

export function MapLoadingFallback({ className }: { className?: string }) {
  const t = useTranslations("common");
  return (
    <div
      className={
        className ??
        "flex h-90 items-center justify-center rounded-2xl border border-white/10 bg-surface-lowest text-sm text-muted-foreground md:h-105"
      }
    >
      {t("mapLoading")}
    </div>
  );
}