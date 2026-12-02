"use client";

import { useTranslations } from "next-intl";

import { LoadingCenter } from "@/components/shared/loading";
import { cn } from "@/lib/utils";

export function MapLoadingFallback({ className }: { className?: string }) {
  const t = useTranslations("common");
  return (
    <LoadingCenter
      className={cn(
        "h-90 rounded-2xl border border-white/10 bg-surface-lowest md:h-105",
        className,
      )}
      size={36}
      message={t("mapLoading")}
    />
  );
}