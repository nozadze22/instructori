"use client";

import { CalendarClock, Check, Download, Package, Wallet } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import type { PaymentInvoice } from "@/features/payments/api/payments";
import { formatPackageDuration } from "@/features/payments/components/package-plan-catalog-ui";
import { userInitials } from "@/lib/user-display";
import { cn } from "@/lib/utils";

export type InvoiceCardPayer = {
  fullName: string;
  email: string;
  avatarUrl?: string | null;
};

function formatPaidAt(value: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("ka-GE", {
    dateStyle: "long",
    timeStyle: "short",
  }).format(new Date(value));
}

const providerLabel: Record<PaymentInvoice["paymentProvider"], string> = {
  BOG: "ბანკომატიკი",
  MOCK: "ტესტი",
};

export function InvoiceCard({
  invoice,
  payer,
  onDownload,
  className,
}: {
  invoice: PaymentInvoice;
  payer: InvoiceCardPayer;
  onDownload: () => void;
  className?: string;
}) {
  const invoiceId = invoice.invoiceNumber ?? invoice.id;
  const packageLabel = invoice.serviceName ?? "პაკეტი";
  const duration =
    invoice.durationDays != null
      ? formatPackageDuration(invoice.durationDays)
      : null;
  const initials = userInitials({ fullName: payer.fullName });

  return (
    <article
      className={cn(
        "group relative flex h-full w-full flex-col overflow-hidden rounded-[1.75rem] border border-primary/15 bg-white shadow-[0_8px_30px_-12px_rgba(15,23,42,0.12)] ring-1 ring-black/5 dark:bg-surface-low",
        "transform-gpu backface-hidden motion-reduce:transition-none",
        "transition-[transform,box-shadow,border-color] duration-[750ms] ease-[cubic-bezier(0.33,1,0.68,1)]",
        "[@media(hover:hover)]:hover:-translate-y-0.5 [@media(hover:hover)]:hover:border-primary/28",
        "[@media(hover:hover)]:hover:shadow-[0_22px_44px_-16px_rgba(37,99,235,0.22)]",
        className,
      )}
    >
      <div
        className="pointer-events-none absolute -right-12 -top-12 size-40 rounded-full bg-sky-400/10 blur-3xl opacity-70 transition-opacity duration-[900ms] ease-in-out [@media(hover:hover)]:group-hover:opacity-100"
        aria-hidden
      />

      <header className="relative border-b border-primary/10 bg-gradient-to-br from-primary/12 via-white to-emerald-400/8 px-5 pb-5 pt-5 sm:px-6 sm:pb-6 sm:pt-6 dark:from-primary/18 dark:via-surface-low dark:to-emerald-500/10">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <code className="max-w-full break-all rounded-lg bg-white/80 px-2.5 py-1 font-mono text-xs font-semibold tracking-wide text-primary ring-1 ring-primary/15 dark:bg-surface-low/90">
            {invoiceId}
          </code>
          <PaidBadge />
        </div>

        <div className="mt-5 flex flex-col items-center text-center sm:mt-6">
          <Avatar className="size-16 rounded-2xl shadow-md ring-[3px] ring-white transition-transform duration-[750ms] ease-[cubic-bezier(0.33,1,0.68,1)] [@media(hover:hover)]:group-hover:scale-[1.03] motion-reduce:transition-none dark:ring-surface-low sm:size-[4.5rem]">
            {payer.avatarUrl ? (
              <AvatarImage
                src={payer.avatarUrl}
                alt={payer.fullName}
                className="object-cover"
              />
            ) : null}
            <AvatarFallback className="rounded-2xl bg-linear-to-br from-primary/30 to-sky-500/25 text-lg font-bold text-primary">
              {initials}
            </AvatarFallback>
          </Avatar>
          <h3 className="mt-3 text-lg font-bold tracking-tight text-foreground sm:text-xl">
            {payer.fullName}
          </h3>
          <p className="mt-1 max-w-full break-all px-1 text-sm text-muted-foreground">
            {payer.email}
          </p>
        </div>
      </header>

      <div className="flex flex-1 flex-col gap-3 px-5 py-5 sm:px-6">
        <div className="grid gap-3 sm:grid-cols-2">
          <InfoTile
            icon={Package}
            label="პაკეტი"
            value={packageLabel}
            hint={duration ?? undefined}
          />
          <InfoTile
            icon={Wallet}
            label="თანხა"
            value={`₾${invoice.amountGel}`}
            hint={invoice.currency}
            accent
          />
        </div>

        <div className="flex gap-3 rounded-2xl bg-muted/45 px-4 py-3.5 ring-1 ring-border/50">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-primary shadow-sm ring-1 ring-border/50 dark:bg-surface-low">
            <CalendarClock className="size-4" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold tracking-[0.12em] text-muted-foreground uppercase">
              გადახდის თარიღი
            </p>
            <p className="mt-1 text-sm font-semibold leading-snug text-foreground">
              {formatPaidAt(invoice.paidAt)}
            </p>
            <p className="mt-1.5 inline-flex rounded-md bg-background px-2 py-0.5 text-xs font-semibold text-muted-foreground ring-1 ring-border/60">
              {providerLabel[invoice.paymentProvider]}
            </p>
          </div>
        </div>
      </div>

      <footer className="mt-auto border-t border-border/60 bg-surface-container/25 px-5 py-4 sm:px-6 dark:bg-surface-low/60">
        <Button
          type="button"
          className={cn(
            "h-11 w-full gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground shadow-md shadow-primary/20",
            "transition-[background-color,box-shadow,transform] duration-500 ease-[cubic-bezier(0.33,1,0.68,1)] motion-reduce:transition-none",
            "hover:bg-primary/92 hover:shadow-lg hover:shadow-primary/26",
            "active:scale-[0.99] active:duration-150",
          )}
          onClick={onDownload}
        >
          <Download className="size-4" aria-hidden />
          ინვოისის ჩამოტვირთვა
        </Button>
      </footer>
    </article>
  );
}

function PaidBadge() {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-500/14 px-3 py-1 text-[10px] font-bold tracking-[0.1em] text-emerald-800 uppercase ring-1 ring-emerald-500/30 dark:text-emerald-200">
      <span className="flex size-4 items-center justify-center rounded-full bg-emerald-500 text-white">
        <Check className="size-2.5 stroke-[3]" aria-hidden />
      </span>
      გადახდილი
    </span>
  );
}

function InfoTile({
  icon: Icon,
  label,
  value,
  hint,
  accent,
}: {
  icon: typeof Package;
  label: string;
  value: string;
  hint?: string;
  accent?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl px-4 py-3.5 ring-1",
        accent
          ? "bg-primary/6 ring-primary/15"
          : "bg-muted/35 ring-border/50",
      )}
    >
      <p className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.12em] text-muted-foreground uppercase">
        <Icon className="size-3.5 text-primary" aria-hidden />
        {label}
      </p>
      <p
        className={cn(
          "mt-1.5 font-bold leading-tight",
          accent
            ? "text-3xl tracking-tight text-primary tabular-nums"
            : "text-base text-foreground",
        )}
      >
        {value}
      </p>
      {hint ? (
        <p className="mt-0.5 text-sm font-medium text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}