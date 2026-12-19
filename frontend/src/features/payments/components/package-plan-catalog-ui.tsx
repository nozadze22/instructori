"use client";

import type { ReactNode } from "react";
import {
  Check,
  CreditCard,
  Package,
  Shield,
  Sparkles,
  Zap,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import type { PlatformServiceCatalogItem } from "@/features/payments/api/payments";
import {
  hasPackageDiscount,
  priceAfterDiscount,
} from "@/features/payments/lib/package-pricing";
import { cn } from "@/lib/utils";

export const packagePurchaseButtonClassName =
  "gap-2.5 rounded-xl border-0 bg-linear-to-r from-primary to-sky-600 text-base font-bold text-primary-foreground shadow-lg shadow-primary/30 transition-[transform,box-shadow,filter] hover:brightness-105 hover:shadow-xl hover:shadow-primary/35 active:scale-[0.99]";

export const packagePurchaseButtonFeaturedClassName =
  "gap-2.5 rounded-xl border-0 bg-linear-to-r from-amber-500 via-primary to-sky-600 text-base font-bold text-white shadow-lg shadow-amber-500/25 transition-[transform,box-shadow,filter] hover:brightness-105 hover:shadow-xl hover:shadow-amber-500/30 active:scale-[0.99]";

export function PackagesCatalogShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative mx-auto w-full max-w-7xl overflow-hidden px-4 py-10 sm:px-6 md:py-14 lg:px-10 lg:py-16">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-x-0 top-0 h-[28rem] bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,color-mix(in_oklch,var(--primary)_18%,transparent),transparent)]" />
        <div className="absolute -top-24 -left-32 size-80 rounded-full bg-sky-400/15 blur-3xl" />
        <div className="absolute top-32 -right-20 size-96 rounded-full bg-primary/12 blur-3xl" />
        <div className="absolute bottom-0 left-1/2 h-48 w-[min(100%,42rem)] -translate-x-1/2 rounded-full bg-violet-500/8 blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.35] dark:opacity-20"
          style={{
            backgroundImage:
              "linear-gradient(color-mix(in oklch, var(--border) 40%, transparent) 1px, transparent 1px), linear-gradient(90deg, color-mix(in oklch, var(--border) 40%, transparent) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
            maskImage:
              "radial-gradient(ellipse 70% 55% at 50% 15%, black, transparent)",
          }}
        />
      </div>
      <div className="relative z-10">{children}</div>
    </div>
  );
}

export function PackageSelectionSteps({
  activeIndex,
}: {
  activeIndex: 0 | 1 | 2;
}) {
  const steps = [
    { label: "რეგისტრაცია", icon: Check },
    { label: "პაკეტის არჩევა", icon: Package },
    { label: "გადახდა", icon: CreditCard },
  ] as const;

  return (
    <ol className="mx-auto mt-8 flex max-w-2xl flex-wrap items-center justify-center gap-y-3 sm:gap-x-1">
      {steps.map((step, index) => {
        const done = index < activeIndex;
        const active = index === activeIndex;
        const Icon = step.icon;

        return (
          <li key={step.label} className="flex items-center">
            <span
              className={cn(
                "inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition-all sm:text-sm",
                done &&
                  "border-emerald-500/40 bg-emerald-500/12 text-emerald-800 shadow-sm shadow-emerald-500/10 dark:text-emerald-200",
                active &&
                  "border-primary/45 bg-primary/15 text-primary shadow-md shadow-primary/15 ring-2 ring-primary/15",
                !done &&
                  !active &&
                  "border-border/70 bg-surface-container/80 text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "flex size-6 items-center justify-center rounded-full text-[11px] font-bold tabular-nums",
                  done && "bg-emerald-500/20 text-emerald-700 dark:text-emerald-200",
                  active && "bg-primary/20 text-primary",
                  !done && !active && "bg-muted text-muted-foreground",
                )}
              >
                {done ? <Check className="size-3.5" aria-hidden /> : index + 1}
              </span>
              <Icon className="size-3.5 shrink-0 opacity-80" aria-hidden />
              {step.label}
            </span>
            {index < steps.length - 1 ? (
              <span
                className="mx-2 hidden h-px w-8 bg-linear-to-r from-border via-primary/25 to-border sm:block"
                aria-hidden
              />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

export function displayPackageTitle(item: { name: string; slug: string }) {
  const name = item.name.trim();
  const slug = item.slug.trim();
  if (slug.length > 0 && name.toLowerCase().endsWith(slug.toLowerCase())) {
    const trimmed = name.slice(0, name.length - slug.length).trim();
    if (trimmed.length > 0) return trimmed;
  }
  return name;
}

function packageAccent(slug: string) {
  if (slug.includes("featured")) {
    return {
      icon: Sparkles,
      label: "რეკომენდებული",
      gradient: "from-amber-500/14 via-primary/10 to-sky-500/12",
      iconBg: "border-amber-400/35 bg-linear-to-br from-amber-400/25 to-primary/20 text-amber-900 dark:text-amber-100",
      priceAccent: "text-primary",
    };
  }
  return {
    icon: Zap,
    label: null as string | null,
    gradient: "from-primary/8 via-white/50 to-sky-500/10 dark:via-surface-low/80",
    iconBg: "border-primary/20 bg-linear-to-br from-primary/15 to-sky-500/10 text-primary",
    priceAccent: "text-foreground",
  };
}

export function formatPackageDuration(durationDays: number | null) {
  if (durationDays == null) return "პერიოდი არ არის შეზღუდული";
  return `${durationDays} დღე`;
}

type DescriptionMode = "list" | "paragraphs" | "paragraph";

export function normalizePackageDescription(text: string): {
  mode: DescriptionMode;
  lines: string[];
} {
  const trimmed = text.trim();
  const lines = trimmed
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return { mode: "paragraph", lines: [] };
  }

  if (lines.length === 1) {
    return { mode: "paragraph", lines };
  }

  const bulletLines = lines.map((line) =>
    line.replace(/^[-•*–]\s?/, ""),
  );
  const hasBullets = lines.every((line) => /^[-•*–]\s?/.test(line));

  if (hasBullets) {
    return { mode: "list", lines: bulletLines };
  }

  const shortLines = lines.every((line) => line.length <= 96);
  if (lines.length >= 3 && shortLines) {
    return { mode: "list", lines: bulletLines };
  }

  const longLine = lines.some((line) => line.length > 160);
  if (longLine || lines.length > 6) {
    return { mode: "paragraph", lines: [trimmed.replace(/\n+/g, " ")] };
  }

  return { mode: "paragraphs", lines };
}

function PackageDescriptionBody({
  mode,
  lines,
}: {
  mode: DescriptionMode;
  lines: string[];
}) {
  if (lines.length === 0) return null;

  if (mode === "list") {
    return (
      <ul className="space-y-2.5 text-sm leading-relaxed text-muted-foreground">
        {lines.map((line, index) => (
          <li key={`${index}-${line.slice(0, 24)}`} className="flex gap-2.5">
            <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary">
              <Check className="size-3" aria-hidden />
            </span>
            <span>{line}</span>
          </li>
        ))}
      </ul>
    );
  }

  if (mode === "paragraph") {
    return (
      <p className="text-sm leading-relaxed text-muted-foreground sm:text-[0.95rem] sm:leading-7">
        {lines[0]}
      </p>
    );
  }

  return (
    <div className="space-y-2.5">
      {lines.map((line, index) => (
        <p
          key={`${index}-${line.slice(0, 24)}`}
          className="text-sm leading-relaxed text-muted-foreground sm:text-[0.95rem] sm:leading-7"
        >
          {line}
        </p>
      ))}
    </div>
  );
}

function PackageDescription({ text }: { text: string }) {
  const normalized = normalizePackageDescription(text);
  return <PackageDescriptionBody {...normalized} />;
}

export function PackagePlanCard({
  item,
  selected,
  featured,
  busy,
  disabled,
  onSelect,
  selectLabel = "არჩევა და გადახდა",
  selectedLabel = "არჩეული",
}: {
  item: PlatformServiceCatalogItem;
  selected: boolean;
  featured?: boolean;
  busy?: boolean;
  disabled?: boolean;
  onSelect: () => void;
  selectLabel?: ReactNode;
  selectedLabel?: ReactNode;
}) {
  const title = displayPackageTitle(item);
  const accent = packageAccent(item.slug);
  const Icon = accent.icon;
  const duration = formatPackageDuration(item.durationDays);
  const showFeatured = featured ?? Boolean(accent.label);

  return (
    <article
      className={cn(
        "group/plan relative flex h-full w-full flex-col overflow-hidden rounded-[1.75rem] border bg-linear-to-br shadow-lg transition-[transform,box-shadow] duration-300",
        accent.gradient,
        showFeatured &&
          "z-10 border-amber-400/35 shadow-xl shadow-amber-500/15 lg:-translate-y-1 lg:scale-[1.02]",
        selected
          ? "border-primary/50 shadow-2xl shadow-primary/20 ring-2 ring-primary/30"
          : !showFeatured &&
              "border-border/70 bg-white/80 hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-xl hover:shadow-primary/12 dark:bg-surface-low/90",
        busy && "opacity-80",
      )}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-linear-to-r from-transparent via-primary/50 to-transparent opacity-80" />

      {showFeatured ? (
        <span className="absolute top-4 right-4 z-10 inline-flex items-center gap-1 rounded-full border border-amber-400/45 bg-amber-500/20 px-3 py-1 text-[10px] font-bold tracking-wider text-amber-950 uppercase shadow-sm backdrop-blur-sm dark:text-amber-50">
          <Sparkles className="size-3" aria-hidden />
          {accent.label ?? "პოპულარული"}
        </span>
      ) : null}

      <div className="relative flex flex-1 flex-col p-6 sm:p-7">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div
            className={cn(
              "flex size-12 shrink-0 items-center justify-center rounded-2xl border shadow-md shadow-black/5",
              accent.iconBg,
            )}
          >
            <Icon className="size-6" aria-hidden />
          </div>
        </div>

        <h3 className="pr-20 text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
          {title}
        </h3>

        <p className="mt-2.5 inline-flex w-fit items-center gap-1.5 rounded-full border border-border/60 bg-surface-container/90 px-3 py-1 text-xs font-semibold text-muted-foreground">
          <span className="text-foreground/80">ვადა</span>
          <span aria-hidden>·</span>
          {duration}
        </p>

        <div className="mt-5 flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-white/20 bg-white/70 shadow-inner shadow-black/[0.03] ring-1 ring-border/50 backdrop-blur-sm dark:bg-surface-lowest/75">
          <p className="shrink-0 border-b border-border/40 bg-muted/30 px-4 py-2.5 text-[11px] font-bold tracking-[0.14em] text-muted-foreground uppercase">
            რას იღებ
          </p>
          <div className="max-h-56 flex-1 overflow-y-auto px-4 py-3.5 [scrollbar-gutter:stable]">
            {item.description ? (
              <PackageDescription text={item.description} />
            ) : (
              <p className="text-sm leading-relaxed text-muted-foreground">
                დეტალური აღწერა პაკეტზე მალე დაემატება. გადახდის შემდეგ წვდომა
                აქტიურდება მითითებული ვადით.
              </p>
            )}
          </div>
        </div>

        <div className="mt-5 shrink-0 rounded-2xl border border-border/60 bg-white/90 p-4 shadow-sm dark:bg-surface-low/95 sm:p-5">
          <div className="flex items-end justify-between gap-3 border-b border-dashed border-border/50 pb-4">
            <div>
              <p className="text-[11px] font-bold tracking-[0.12em] text-muted-foreground uppercase">
                {hasPackageDiscount(item.priceGel, item.discountPercent)
                  ? "აქციის ფასი"
                  : "ერთჯერადი ფასი"}
              </p>
              <p className="mt-1 flex flex-wrap items-baseline gap-2 tabular-nums">
                <span
                  className={cn(
                    "text-4xl font-extrabold tracking-tight sm:text-[2.35rem]",
                    accent.priceAccent,
                  )}
                >
                  ₾
                  {priceAfterDiscount(item.priceGel, item.discountPercent)}
                </span>
                {hasPackageDiscount(item.priceGel, item.discountPercent) ? (
                  <>
                    <span className="text-lg font-semibold text-muted-foreground line-through">
                      ₾{item.priceGel}
                    </span>
                    <span className="rounded-md bg-primary/12 px-1.5 py-0.5 text-xs font-bold text-primary">
                      −{item.discountPercent}%
                    </span>
                  </>
                ) : null}
                <span className="text-sm font-semibold text-muted-foreground">
                  GEL
                </span>
              </p>
            </div>
            <p className="max-w-[9.5rem] text-right text-[11px] leading-snug text-muted-foreground">
              ბანკის დადასტურების შემდეგ იხსნება წვდომა
            </p>
          </div>

          <Button
            type="button"
            size="lg"
            disabled={disabled || busy}
            onClick={onSelect}
            className={cn(
              "mt-4 h-12 w-full sm:h-[3.25rem] sm:text-base",
              selected
                ? "bg-primary! text-primary-foreground! hover:bg-primary/90!"
                : showFeatured
                  ? packagePurchaseButtonFeaturedClassName
                  : packagePurchaseButtonClassName,
            )}
          >
            {busy ? (
              "იტვირთება..."
            ) : selected ? (
              <>
                <Check className="size-5" aria-hidden />
                {selectedLabel}
              </>
            ) : (
              <>
                <CreditCard className="size-5" aria-hidden />
                {selectLabel}
              </>
            )}
          </Button>
        </div>
      </div>
    </article>
  );
}

export function PackageCatalogTrustNote() {
  return (
    <div className="mx-auto mt-12 flex max-w-3xl flex-wrap items-center justify-center gap-3">
      <p className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-surface-container/60 px-4 py-2 text-xs text-muted-foreground shadow-sm sm:text-sm">
        <Shield className="size-4 shrink-0 text-primary" aria-hidden />
        გადახდა ბანკის დაცულ გვერდზე (BOG)
      </p>
      <p className="inline-flex items-center rounded-full border border-border/70 bg-surface-container/60 px-4 py-2 text-xs text-muted-foreground shadow-sm sm:text-sm">
        რეგისტრაცია უფასოა · ვადა იწყება გადახდის დადასტურების შემდეგ
      </p>
    </div>
  );
}

export function pickFeaturedCatalogSlug(
  items: { slug: string; priceGel: number; sortOrder: number }[],
) {
  const featured = items.find((item) => item.slug.includes("featured"));
  if (featured) return featured.slug;
  if (items.length === 0) return null;
  const sorted = [...items].sort((a, b) => {
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    return b.priceGel - a.priceGel;
  });
  return sorted[0]?.slug ?? null;
}

export function PackageCatalogSkeleton() {
  return (
    <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-6 md:grid-cols-2 md:gap-8 xl:grid-cols-3">
      {Array.from({ length: 3 }).map((_, i) => (
        <div
          key={i}
          className="h-[30rem] animate-pulse rounded-[1.75rem] bg-linear-to-br from-muted/50 to-muted/30 ring-1 ring-border/50"
        />
      ))}
    </div>
  );
}

export function CheckoutSummarySkeleton() {
  return (
    <div className="mx-auto w-full max-w-2xl animate-pulse overflow-hidden rounded-3xl border border-border/50 bg-muted/40">
      <div className="space-y-4 p-6 sm:p-8">
        <div className="h-12 w-12 rounded-2xl bg-muted" />
        <div className="h-8 w-48 rounded-lg bg-muted" />
        <div className="h-6 w-28 rounded-lg bg-muted" />
        <div className="h-40 rounded-2xl bg-muted" />
        <div className="h-24 rounded-2xl bg-muted" />
        <div className="h-12 rounded-xl bg-muted" />
      </div>
    </div>
  );
}

export function CheckoutSummaryCard({
  title,
  serviceSlug,
  description,
  durationLabel,
  priceGel,
  catalogPriceGel,
  priceLabel = "ფასი",
  notice,
  children,
}: {
  title: string;
  serviceSlug: string;
  description?: string | null;
  durationLabel: string;
  priceGel: number;
  catalogPriceGel?: number;
  priceLabel?: string;
  notice?: ReactNode;
  children?: ReactNode;
}) {
  const displayTitle = displayPackageTitle({ name: title, slug: serviceSlug });
  const accent = packageAccent(serviceSlug);
  const Icon = accent.icon;
  const showCatalogCompare =
    catalogPriceGel != null &&
    catalogPriceGel !== priceGel &&
    catalogPriceGel > 0;

  return (
    <article
      className={cn(
        "relative mx-auto flex w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-border/80 bg-gradient-to-br shadow-xl shadow-primary/10",
        accent.gradient,
      )}
    >
      <div className="relative flex flex-1 flex-col p-6 sm:p-8">
        <div className="mb-5 flex size-12 items-center justify-center rounded-2xl border border-white/15 bg-white/80 text-primary shadow-sm dark:bg-surface-container/90">
          <Icon className="size-6" aria-hidden />
        </div>

        <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          {displayTitle}
        </h2>

        <p className="mt-3 inline-flex w-fit items-center rounded-lg bg-surface-container/90 px-3 py-1.5 text-xs font-semibold text-muted-foreground ring-1 ring-border/60">
          ვადა: {durationLabel}
        </p>

        <div className="mt-4 flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-border/60 bg-background/75 dark:bg-surface-low/80">
          <p className="shrink-0 border-b border-border/50 px-4 py-2.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            რას იღებ
          </p>
          <div className="min-h-[9.5rem] flex-1 overflow-y-auto px-4 py-3 [scrollbar-gutter:stable]">
            {description?.trim() ? (
              <PackageDescription text={description} />
            ) : (
              <p className="text-sm leading-relaxed text-muted-foreground">
                დეტალური აღწერა პაკეტზე მალე დაემატება. გადახდის შემდეგ წვდომა
                აქტიურდება მითითებული ვადით.
              </p>
            )}
          </div>
        </div>

        {notice}

        <div className="mt-5 shrink-0 rounded-2xl border border-border/70 bg-background/90 p-4 sm:p-5 dark:bg-surface-low/90">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                {priceLabel}
              </p>
              <p className="mt-0.5 flex flex-wrap items-baseline gap-2 tabular-nums">
                <span className="text-4xl font-extrabold tracking-tight text-foreground">
                  ₾{priceGel}
                </span>
                <span className="text-sm font-medium text-muted-foreground">
                  GEL
                </span>
                {showCatalogCompare ? (
                  <span className="text-sm text-muted-foreground line-through">
                    ₾{catalogPriceGel}
                  </span>
                ) : null}
              </p>
              {showCatalogCompare ? (
                <p className="mt-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                  კატალოგის ფასი ₾{catalogPriceGel} — შენს ანგარიშზე სპეციალური
                  პირობაა.
                </p>
              ) : null}
            </div>
            <p className="max-w-[12rem] text-right text-xs leading-relaxed text-muted-foreground">
              გადახდის შემდეგ ბანკის დადასტურებით იხსნება წვდომა
            </p>
          </div>

          {children ? <div className="mt-4 flex flex-col gap-3">{children}</div> : null}
        </div>
      </div>
    </article>
  );
}

export function CheckoutEmptyState({
  message,
  action,
}: {
  message: string;
  action: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-md text-center">
      <p className="text-sm leading-relaxed text-muted-foreground">{message}</p>
      <div className="mt-6 flex justify-center">{action}</div>
    </div>
  );
}