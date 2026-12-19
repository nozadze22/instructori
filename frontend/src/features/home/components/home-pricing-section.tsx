"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { CheckCircle2, CircleAlert, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fetchPlatformServiceCatalog } from "@/features/payments/api/payments";
import {
  displayPackageTitle,
  formatPackageDuration,
  normalizePackageDescription,
  pickFeaturedCatalogSlug,
} from "@/features/payments/components/package-plan-catalog-ui";
import {
  hasPackageDiscount,
  priceAfterDiscount,
} from "@/features/payments/lib/package-pricing";
import { cn } from "@/lib/utils";

function pricingGridClass(count: number) {
  if (count <= 1) return "max-w-md md:grid-cols-1";
  if (count === 2) return "max-w-3xl md:grid-cols-2";
  return "max-w-5xl md:grid-cols-3";
}

function HomePricingSkeleton() {
  return (
    <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 pt-2 md:grid-cols-3">
      {Array.from({ length: 3 }).map((_, i) => (
        <div
          key={i}
          className="h-[24rem] animate-pulse rounded-[1.75rem] bg-gradient-to-b from-muted/40 to-muted/20 ring-1 ring-border/50"
        />
      ))}
    </div>
  );
}

export function HomePricingSection() {
  const router = useRouter();
  const t = useTranslations("home");

  const catalog = useQuery({
    queryKey: ["platform-services", "catalog", "home"],
    queryFn: fetchPlatformServiceCatalog,
    staleTime: 60_000,
  });

  const items = useMemo(
    () =>
      (catalog.data ?? [])
        .filter((item) => item.isActive)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [catalog.data],
  );

  const featuredSlug = useMemo(
    () => pickFeaturedCatalogSlug(items),
    [items],
  );

  const displayItems = useMemo(() => {
    if (!featuredSlug) return items;
    return [...items].sort((a, b) => {
      if (a.slug === featuredSlug) return -1;
      if (b.slug === featuredSlug) return 1;
      return a.sortOrder - b.sortOrder;
    });
  }, [featuredSlug, items]);

  return (
    <section
      id="support"
      className="relative overflow-hidden border-y border-border/40 bg-gradient-to-b from-slate-100/80 via-background to-slate-50/60 px-4 py-16 md:py-20 dark:from-surface-lowest dark:via-surface-low dark:to-surface-lowest"
    >
      <div className="pointer-events-none absolute -right-24 top-0 size-[28rem] rounded-full bg-primary/12 blur-[100px]" />
      <div className="pointer-events-none absolute -left-20 bottom-0 size-80 rounded-full bg-sky-400/15 blur-[90px]" />
      <div
        className="pointer-events-none absolute inset-0 opacity-40 dark:opacity-25"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, color-mix(in oklch, var(--border) 55%, transparent) 1px, transparent 0)",
          backgroundSize: "28px 28px",
          maskImage:
            "linear-gradient(to bottom, transparent, black 15%, black 85%, transparent)",
        }}
      />

      <div className="relative z-10 mx-auto max-w-container">
        <div className="mb-12 space-y-4 text-center">
          <h2 className="text-2xl font-bold tracking-tight md:text-[30px] md:leading-[38px]">
            {t("pricingTitle")}
          </h2>
          <p className="mx-auto max-w-lg text-base text-muted-foreground">
            {t("pricingLead")}
          </p>
        </div>

        {catalog.isLoading ? (
          <HomePricingSkeleton />
        ) : catalog.isError ? (
          <p className="text-center text-sm text-muted-foreground">
            პაკეტები ვერ ჩაიტვირთა. სცადე გვერდის განახლება ან{" "}
            <button
              type="button"
              className="font-medium text-primary underline-offset-2 hover:underline"
              onClick={() => router.push("/register")}
            >
              რეგისტრაცია
            </button>
            .
          </p>
        ) : displayItems.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground">
            პაკეტები მალე გამოჩნდება კატალოგში.
          </p>
        ) : (
          <div
            className={cn(
              "mx-auto grid grid-cols-1 items-stretch gap-6 pt-2 md:gap-7",
              pricingGridClass(displayItems.length),
            )}
          >
            {displayItems.map((item) => {
              const featured = item.slug === featuredSlug;
              const title = displayPackageTitle(item);
              const price = priceAfterDiscount(
                item.priceGel,
                item.discountPercent,
              );
              const discounted = hasPackageDiscount(
                item.priceGel,
                item.discountPercent,
              );
              const description = item.description?.trim() ?? "";
              const parsed = description
                ? normalizePackageDescription(description)
                : null;
              const featureLines =
                parsed?.mode === "list"
                  ? parsed.lines
                  : parsed?.lines.length
                    ? parsed.lines
                    : [];

              return (
                <article
                  key={item.id}
                  className={cn(
                    "group relative flex h-full flex-col overflow-hidden rounded-[1.75rem] transition-all duration-300",
                    featured
                      ? "z-10 -translate-y-0 shadow-[0_28px_60px_-18px_rgb(37_99_235/0.35)] ring-2 ring-primary/45 md:-translate-y-2 md:scale-[1.02]"
                      : "shadow-[0_22px_50px_-22px_rgb(15_23_42/0.18)] ring-1 ring-border/70 hover:-translate-y-1 hover:shadow-[0_26px_55px_-20px_rgb(15_23_42/0.22)]",
                  )}
                >
                  <div
                    className={cn(
                      "absolute inset-0",
                      featured
                        ? "bg-gradient-to-b from-primary/[0.12] via-white to-sky-50/40 dark:from-primary/25 dark:via-surface-low/98 dark:to-surface-lowest"
                        : "bg-gradient-to-b from-white via-slate-50/90 to-white dark:from-surface-low dark:via-surface-low/95 dark:to-surface-lowest",
                    )}
                  />
                  {featured ? (
                    <>
                      <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-primary/70 to-transparent" />
                      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_90%_55%_at_50%_-5%,rgb(147_197_253/0.35),transparent_60%)] dark:bg-[radial-gradient(ellipse_90%_55%_at_50%_-5%,rgb(59_130_246/0.22),transparent_60%)]" />
                    </>
                  ) : (
                    <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgb(148_163_184/0.12),transparent_55%)]" />
                  )}

                  <header className="relative space-y-3 px-7 pt-7 pb-1">
                    <div className="flex min-h-7 items-center justify-between gap-2">
                      {featured ? (
                        <Badge className="gap-1 rounded-full bg-primary px-3.5 py-1 text-xs font-semibold tracking-wide text-primary-foreground shadow-md shadow-primary/35">
                          <Sparkles className="size-3" aria-hidden />
                          {t("recommended")}
                        </Badge>
                      ) : (
                        <span className="min-h-7" aria-hidden />
                      )}
                      {discounted ? (
                        <span className="rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-[11px] font-bold text-primary tabular-nums">
                          −{item.discountPercent}%
                        </span>
                      ) : null}
                    </div>
                    <h3 className="text-[1.35rem] leading-tight font-semibold tracking-tight text-foreground">
                      {title}
                    </h3>
                  </header>

                  <div className="relative flex flex-1 flex-col gap-5 px-7 pt-3 pb-2">
                    <div
                      className={cn(
                        "rounded-2xl border px-4 py-4",
                        featured
                          ? "border-primary/20 bg-gradient-to-br from-primary/[0.08] to-primary/[0.02] shadow-inner shadow-primary/5"
                          : "border-border/60 bg-white/60 shadow-sm dark:bg-white/[0.04]",
                      )}
                    >
                      <div className="flex flex-wrap items-end gap-x-2 gap-y-1">
                        <span className="text-[2.15rem] leading-none font-extrabold tracking-tight text-foreground tabular-nums">
                          ₾{price}
                        </span>
                        {discounted ? (
                          <span className="pb-1 text-base font-semibold text-muted-foreground line-through tabular-nums">
                            ₾{item.priceGel}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-2 text-sm font-medium text-muted-foreground">
                        {formatPackageDuration(item.durationDays)}
                      </p>
                    </div>

                    {featureLines.length > 0 ? (
                      <ul className="flex-1 space-y-3">
                        {featureLines.map((feature) => (
                          <li
                            key={feature}
                            className="flex items-start gap-2.5 text-sm leading-snug text-muted-foreground"
                          >
                            <span
                              className={cn(
                                "mt-0.5 flex size-[18px] shrink-0 items-center justify-center rounded-full",
                                featured
                                  ? "bg-primary/20 text-primary ring-1 ring-primary/30"
                                  : "bg-primary/10 text-primary ring-1 ring-primary/15",
                              )}
                            >
                              <CheckCircle2 className="size-3" />
                            </span>
                            <span
                              className={cn(
                                featured && "text-foreground/88",
                              )}
                            >
                              {feature}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : description ? (
                      <p className="flex-1 text-sm leading-relaxed text-muted-foreground">
                        {parsed?.mode === "paragraph"
                          ? parsed.lines[0]
                          : description}
                      </p>
                    ) : null}
                  </div>

                  <footer className="relative mt-auto border-t border-border/50 bg-gradient-to-t from-slate-100/80 to-transparent px-7 py-5 dark:border-white/10 dark:from-black/25">
                    <Button
                      className={cn(
                        "h-11 w-full shrink-0 rounded-xl text-sm font-semibold transition-all duration-300",
                        featured
                          ? "bg-primary text-primary-foreground shadow-lg shadow-primary/35 hover:scale-[1.02] hover:bg-primary/90 hover:shadow-primary/45"
                          : "border border-border/70 bg-white/80 text-foreground shadow-sm hover:border-primary/30 hover:bg-white dark:border-white/15 dark:bg-white/10 dark:hover:bg-white/15",
                      )}
                      variant={featured ? "default" : "outline"}
                      onClick={() => router.push("/register")}
                    >
                      {t("ctaStart")}
                    </Button>
                  </footer>
                </article>
              );
            })}
          </div>
        )}

        <p
          role="note"
          className="mx-auto mt-10 flex max-w-2xl items-start gap-3 rounded-2xl border border-primary/25 bg-white/75 px-4 py-3.5 text-left text-sm leading-relaxed text-muted-foreground shadow-[0_12px_40px_-20px_rgb(37_99_235/0.25)] backdrop-blur-sm sm:px-5 dark:border-primary/30 dark:bg-surface-low/85"
        >
          <CircleAlert
            className="mt-0.5 size-5 shrink-0 text-primary"
            aria-hidden
          />
          <span>{t("pricingInstructorNotice")}</span>
        </p>
      </div>
    </section>
  );
}