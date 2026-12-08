"use client";

import type { ReactNode } from "react";
import {
  ArrowRight,
  Check,
  CreditCard,
  Loader2,
  Package,
  Shield,
  ShoppingCart,
  Sparkles,
  Zap,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import type { PlatformServiceCatalogItem } from "@/features/payments/api/payments";
import { cn } from "@/lib/utils";

export function PackagesCatalogShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 md:py-14 lg:py-16">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_top,rgba(59,130,246,0.14),transparent_68%)]" />
      <div className="relative z-10">{children}</div>
    </div>
  );
}

export function PackageSelectionSteps({
  activeIndex,
}: {
  activeIndex: 0 | 1 | 2 | 3;
}) {
  const steps = [
    { label: "რეგისტრაცია", icon: Check },
    { label: "პაკეტის არჩევა", icon: Package },
    { label: "კალათა", icon: ShoppingCart },
    { label: "Checkout", icon: CreditCard },
  ] as const;

  return (
    <ol className="mt-8 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
      {steps.map((step, index) => {
        const done = index < activeIndex;
        const active = index === activeIndex;
        const Icon = step.icon;

        return (
          <li key={step.label} className="flex items-center gap-2 sm:gap-3">
            <span
              className={cn(
                "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors sm:text-sm",
                done &&
                  "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
                active &&
                  "border-primary/40 bg-primary/12 text-primary shadow-sm shadow-primary/10",
                !done &&
                  !active &&
                  "border-border/80 bg-surface-container/60 text-muted-foreground",
              )}
            >
              <Icon className="size-3.5 shrink-0" aria-hidden />
              {step.label}
            </span>
            {index < steps.length - 1 ? (
              <span
                className="hidden h-px w-6 bg-border sm:block"
                aria-hidden
              />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

export function displayPackageTitle(item: PlatformServiceCatalogItem) {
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
      ring: "ring-amber-400/30",
      gradient: "from-amber-500/12 via-primary/8 to-sky-500/10",
    };
  }
  return {
    icon: Zap,
    label: null as string | null,
    ring: "ring-primary/15",
    gradient: "from-primary/10 via-transparent to-sky-500/8",
  };
}

export function formatPackageDuration(durationDays: number | null) {
  if (durationDays == null) return "პერიოდი არ არის შეზღუდული";
  return `${durationDays} დღე`;
}

export function PackagePlanCard({
  item,
  selected,
  featured,
  busy,
  disabled,
  onSelect,
  selectLabel = "კალათაში",
  selectedLabel = "კალათაშია",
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
    <button
      type="button"
      disabled={disabled || busy}
      onClick={onSelect}
      className={cn(
        "group relative flex w-full flex-col overflow-hidden rounded-2xl border text-left transition-all duration-200",
        "bg-gradient-to-br shadow-sm hover:-translate-y-0.5 hover:shadow-lg",
        accent.gradient,
        selected
          ? "border-primary/50 shadow-lg shadow-primary/15 ring-2 ring-primary/25"
          : "border-border/80 hover:border-primary/35",
        busy && "pointer-events-none opacity-80",
      )}
    >
      {showFeatured ? (
        <span className="absolute top-4 right-4 z-10 rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-amber-800 uppercase dark:text-amber-200">
          {accent.label ?? "პოპულარული"}
        </span>
      ) : null}

      <div className={cn("relative flex flex-1 flex-col p-5 sm:p-6", accent.ring)}>
        <div className="mb-4 flex size-11 items-center justify-center rounded-xl border border-white/15 bg-white/70 text-primary shadow-sm dark:bg-surface-container/90">
          <Icon className="size-5" aria-hidden />
        </div>

        <h3 className="pr-20 text-lg font-bold tracking-tight text-foreground sm:text-xl">
          {title}
        </h3>

        {item.description ? (
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
            {item.description}
          </p>
        ) : null}

        <p className="mt-3 inline-flex w-fit items-center rounded-lg bg-surface-container/80 px-2.5 py-1 text-xs font-medium text-muted-foreground ring-1 ring-border/60">
          {duration}
        </p>

        <div className="mt-auto flex items-end justify-between gap-4 pt-6">
          <div>
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              ფასი
            </p>
            <p className="flex items-baseline gap-1 tabular-nums">
              <span className="text-3xl font-extrabold tracking-tight text-foreground">
                ₾{item.priceGel}
              </span>
              <span className="text-sm text-muted-foreground">GEL</span>
            </p>
          </div>

          <span
            className={cn(
              "inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors",
              selected
                ? "bg-primary text-primary-foreground"
                : "border border-border/80 bg-white/90 text-foreground group-hover:border-primary/40 group-hover:text-primary dark:bg-surface-container",
            )}
          >
            {selected ? (
              <>
                <Check className="mr-1.5 size-4" aria-hidden />
                {selectedLabel}
              </>
            ) : (
              selectLabel
            )}
          </span>
        </div>

        {selected ? (
          <span className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-primary/20" />
        ) : null}
      </div>
    </button>
  );
}

export function PackageCatalogTrustNote() {
  return (
    <p className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-center text-xs text-muted-foreground sm:text-sm">
      <span className="inline-flex items-center gap-1.5">
        <Shield className="size-3.5 text-primary" aria-hidden />
        გადახდა ბანკის დაცულ გვერდზე
      </span>
      <span className="hidden h-3 w-px bg-border sm:block" aria-hidden />
      <span>რეგისტრაცია უფასოა · პაკეტის ვადა დადასტურების შემდეგ იწყება</span>
    </p>
  );
}

export function PackageSelectionBar({
  selectedName,
  selectedPriceGel,
  busy,
  onContinue,
}: {
  selectedName: string | null;
  selectedPriceGel: number | null;
  busy: boolean;
  onContinue: () => void;
}) {
  if (!selectedName) {
    return (
      <p className="mt-10 rounded-2xl border border-dashed border-border/80 bg-surface-container/40 px-4 py-5 text-center text-sm text-muted-foreground">
        ჯერ აირჩიეთ ერთი პაკეტი — შემდეგ გადახდის გაგრძელება გამოჩნდება აქ.
      </p>
    );
  }

  return (
    <div className="sticky bottom-4 z-20 mt-10 rounded-2xl border border-primary/20 bg-white/95 p-4 shadow-xl shadow-slate-900/10 backdrop-blur-md dark:border-white/10 dark:bg-surface-low/95 sm:flex sm:items-center sm:justify-between sm:gap-4 sm:p-5">
      <div className="min-w-0 text-center sm:text-left">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          არჩეული პაკეტი
        </p>
        <p className="mt-0.5 truncate font-semibold text-foreground">
          {selectedName}
          {selectedPriceGel != null ? (
            <span className="ml-2 font-bold text-primary tabular-nums">
              ₾{selectedPriceGel}
            </span>
          ) : null}
        </p>
      </div>
      <Button
        type="button"
        size="lg"
        className="mt-3 h-11 w-full rounded-xl shadow-md shadow-primary/20 sm:mt-0 sm:w-auto sm:min-w-[12rem]"
        disabled={busy}
        onClick={onContinue}
      >
        {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
        გადახდის გაგრძელება
        <ArrowRight className="size-4" aria-hidden />
      </Button>
    </div>
  );
}

export function PackageCatalogSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 3 }).map((_, i) => (
        <div
          key={i}
          className="h-64 animate-pulse rounded-2xl bg-muted/60 ring-1 ring-border/50"
        />
      ))}
    </div>
  );
}

export function CheckoutSummarySkeleton() {
  return (
    <div className="mx-auto max-w-lg animate-pulse rounded-2xl bg-muted/50 p-8 ring-1 ring-border/50">
      <div className="mx-auto h-11 w-11 rounded-xl bg-muted" />
      <div className="mx-auto mt-6 h-7 w-48 rounded-lg bg-muted" />
      <div className="mx-auto mt-3 h-4 w-32 rounded bg-muted" />
      <div className="mx-auto mt-10 h-12 w-36 rounded-xl bg-muted" />
    </div>
  );
}

export function CheckoutSummaryCard({
  title,
  subtitle,
  priceGel,
  priceLabel = "საბოლოო თანხა",
  notice,
  children,
}: {
  title: string;
  subtitle?: ReactNode;
  priceGel: number;
  priceLabel?: string;
  notice?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <article className="mx-auto w-full max-w-lg overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-white via-slate-50/90 to-primary/[0.06] shadow-xl shadow-primary/10 ring-1 ring-black/5 dark:from-surface-low dark:via-surface-low dark:to-primary/10">
      <div className="border-b border-border/60 bg-primary/[0.04] px-6 py-5 sm:px-8">
        <div className="flex size-12 items-center justify-center rounded-xl border border-primary/20 bg-white/90 text-primary shadow-sm dark:bg-surface-container">
          <CreditCard className="size-6" aria-hidden />
        </div>
        <h2 className="mt-4 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          {title}
        </h2>
        {subtitle ? (
          <p className="mt-1.5 text-sm text-muted-foreground">{subtitle}</p>
        ) : null}
      </div>

      <div className="space-y-6 px-6 py-6 sm:px-8 sm:py-7">
        {notice}

        <div className="rounded-xl border border-border/70 bg-white/80 px-4 py-4 dark:bg-surface-container/80">
          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            {priceLabel}
          </p>
          <p className="mt-1 flex items-baseline gap-2 tabular-nums">
            <span className="text-4xl font-extrabold tracking-tight text-foreground">
              ₾{priceGel}
            </span>
            <span className="text-sm text-muted-foreground">GEL</span>
          </p>
        </div>

        {children}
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