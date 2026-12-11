"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  CreditCard,
  Loader2,
  Package,
  Receipt,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { getMe } from "@/features/auth/login/api/login";
import { appHomeForUser } from "@/lib/auth-paths";
import {
  fetchPaymentOrder,
  type PaymentOrderRow,
} from "@/features/payments/api/payments";
import {
  formatPackageDuration,
  PackageSelectionSteps,
  PackagesCatalogShell,
} from "@/features/payments/components/package-plan-catalog-ui";
import { cn } from "@/lib/utils";

const PAID = "PAID";
const TERMINAL_FAIL = new Set(["FAILED", "EXPIRED", "CANCELLED"]);

const STATUS_LABEL_KA: Record<string, string> = {
  AWAITING_PAYMENT: "ბანკის დადასტურების მოლოდინი",
  PENDING: "შეკვეთა მუშავდება",
  PAID: "გადახდა დადასტურებულია",
  FAILED: "გადახდა ვერ დასრულდა",
  EXPIRED: "გადახდის სესიის ვადა ამოიწურა",
  CANCELLED: "გადახდა გაუქმდა",
};

function statusLabelKa(status: string) {
  return STATUS_LABEL_KA[status] ?? "გადახდა მუშავდება";
}

function orderSummary(order: PaymentOrderRow) {
  const name =
    order.purchasedServiceName ?? order.service?.name ?? "პაკეტი";
  const duration =
    order.purchasedDurationDays ?? order.service?.durationDays ?? null;
  const amount = order.purchasedPriceGel ?? order.amountGel;
  return { name, duration, amount };
}

export function PaymentSuccessStatusPage() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId")?.trim() ?? "";
  const router = useRouter();
  const queryClient = useQueryClient();

  const order = useQuery({
    queryKey: ["payments", "order", orderId],
    queryFn: () => fetchPaymentOrder(orderId),
    enabled: Boolean(orderId),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status === PAID || (status && TERMINAL_FAIL.has(status))) {
        return false;
      }
      return 2500;
    },
  });

  useEffect(() => {
    if (order.data?.status !== PAID) return;
    void queryClient.invalidateQueries({ queryKey: ["me"] });
    void queryClient.invalidateQueries({ queryKey: ["payments"] });
    let timer: number | undefined;
    void getMe().then((user) => {
      queryClient.setQueryData(["me"], user);
      if (user.accessStatus === "ACTIVE") {
        timer = window.setTimeout(() => {
          router.replace(appHomeForUser(user));
        }, 3500);
      }
    });
    return () => {
      if (timer) window.clearTimeout(timer);
    };
  }, [order.data?.status, queryClient, router]);

  if (!orderId) {
    return (
      <StatusShell variant="error" title="შეკვეთა ვერ მოიძებნა">
        <p className="text-sm text-muted-foreground">
          ბმული არასწორია ან შეკვეთის ნომერი აკლია.
        </p>
        <Actions>
          <Button
            className="rounded-xl"
            render={<Link href="/packages" />}
            nativeButton={false}
          >
            <Package className="size-4" aria-hidden />
            პაკეტებზე
          </Button>
        </Actions>
      </StatusShell>
    );
  }

  if (order.isLoading || !order.data) {
    return (
      <StatusShell
        variant="processing"
        title="გადახდა მუშავდება"
        showSteps
      >
        <ProcessingBody
          hint="ბანკის პასუხის მოლოდინი — გვერდი ავტომატურად განახლდება."
        />
      </StatusShell>
    );
  }

  if (order.data.status === PAID) {
    const { name, duration, amount } = orderSummary(order.data);

    return (
      <StatusShell
        variant="success"
        title="გადახდა დადასტურებულია"
        showSteps
      >
        <SummaryCard name={name} duration={duration} amount={amount}>
          {order.data.invoiceNumber ? (
            <p className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Receipt className="size-4 shrink-0" aria-hidden />
              ინვოისი{" "}
              <span className="font-mono font-semibold text-foreground">
                {order.data.invoiceNumber}
              </span>
            </p>
          ) : null}
        </SummaryCard>
        <p className="mt-5 text-sm leading-relaxed text-muted-foreground">
          პაკეტი გააქტიურდა. შეგიძლია ნახო გამოწერა ან ინვოისი.
        </p>
        <Actions>
          <Button
            className="rounded-xl"
            render={<Link href="/my-package" />}
            nativeButton={false}
          >
            ჩემი პაკეტი
          </Button>
          <Button
            variant="outline"
            className="rounded-xl"
            render={<Link href="/my-invoices" />}
            nativeButton={false}
          >
            ინვოისები
          </Button>
        </Actions>
      </StatusShell>
    );
  }

  if (TERMINAL_FAIL.has(order.data.status)) {
    return (
      <StatusShell
        variant="error"
        title="გადახდა ვერ დასრულდა"
        showSteps
      >
        <p className="text-sm leading-relaxed text-muted-foreground">
          {statusLabelKa(order.data.status)}. შეგიძლია სცადო ხელახლა ან აირჩიო
          სხვა პაკეტი.
        </p>
        <Actions>
          <Button
            className="rounded-xl"
            render={<Link href="/packages" />}
            nativeButton={false}
          >
            პაკეტების არჩევა
          </Button>
        </Actions>
      </StatusShell>
    );
  }

  const { name, duration, amount } = orderSummary(order.data);

  return (
    <StatusShell variant="processing" title="გადახდა მუშავდება" showSteps>
      <SummaryCard name={name} duration={duration} amount={amount} compact />
      <ProcessingBody
        statusLabel={statusLabelKa(order.data.status)}
        onRefresh={() => void order.refetch()}
        isRefreshing={order.isFetching}
      />
    </StatusShell>
  );
}

export function PaymentFailStatusPage() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId")?.trim();

  return (
    <StatusShell variant="error" title="გადახდა არ დასრულდა" showSteps>
      <p className="text-sm leading-relaxed text-muted-foreground">
        თანხა არ ჩამოგეჭრათ, თუ ბანკში ტრანზაქცია არ დადასტურდა. შეგიძლია ხელახლა
        აირჩიო პაკეტი და გადახდა სცადო.
      </p>
      {orderId ? (
        <p className="mt-3 rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
          შეკვეთა:{" "}
          <span className="font-mono text-foreground/80">{orderId}</span>
        </p>
      ) : null}
      <Actions>
        <Button
          className="rounded-xl"
          render={<Link href="/packages" />}
          nativeButton={false}
        >
          პაკეტების არჩევა
        </Button>
        <Button
          variant="outline"
          className="rounded-xl"
          render={<Link href="/profile/settings" />}
          nativeButton={false}
        >
          პარამეტრები
        </Button>
      </Actions>
    </StatusShell>
  );
}

function SummaryCard({
  name,
  duration,
  amount,
  compact = false,
  children,
}: {
  name: string;
  duration: number | null;
  amount: number;
  compact?: boolean;
  children?: ReactNode;
}) {
  return (
    <div
      className={cn(
        "mt-2 w-full rounded-2xl border border-border/70 bg-linear-to-br from-white/90 via-primary/5 to-sky-500/8 text-left shadow-sm dark:from-surface-low/95 dark:via-primary/10",
        compact ? "px-4 py-3.5" : "px-5 py-4",
      )}
    >
      <p
        className={cn(
          "flex flex-wrap items-center gap-2 font-semibold text-foreground",
          compact ? "text-sm" : "text-base",
        )}
      >
        <Package className="size-4 shrink-0 text-primary" aria-hidden />
        {name}
        {duration != null ? (
          <span className="font-normal text-muted-foreground">
            · {formatPackageDuration(duration)}
          </span>
        ) : null}
      </p>
      <p
        className={cn(
          "mt-2 font-extrabold tabular-nums text-primary",
          compact ? "text-xl" : "text-2xl",
        )}
      >
        ₾{amount}
      </p>
      {children ? <div className="mt-3">{children}</div> : null}
    </div>
  );
}

function ProcessingBody({
  statusLabel = "ბანკის დადასტურების მოლოდინი",
  hint,
  onRefresh,
  isRefreshing,
}: {
  statusLabel?: string;
  hint?: string;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}) {
  return (
    <div className="mt-2 space-y-5">
      <div className="flex flex-col items-center gap-4">
        <div className="relative flex size-20 items-center justify-center">
          <span
            className="absolute inset-0 animate-ping rounded-full bg-primary/15"
            aria-hidden
          />
          <span
            className="absolute inset-2 animate-pulse rounded-full bg-primary/10"
            aria-hidden
          />
          <span className="relative flex size-16 items-center justify-center rounded-2xl bg-linear-to-br from-primary to-sky-600 shadow-lg shadow-primary/30">
            <CreditCard
              className="size-8 text-primary-foreground"
              aria-hidden
            />
          </span>
          <Loader2
            className="absolute -right-1 -bottom-1 size-7 animate-spin rounded-full bg-card p-1 text-primary shadow-md"
            aria-hidden
          />
        </div>
        <p className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/8 px-3 py-1 text-xs font-semibold text-primary">
          <span className="size-1.5 animate-pulse rounded-full bg-primary" />
          {statusLabel}
        </p>
      </div>

      <p className="text-sm leading-relaxed text-muted-foreground">
        {hint ??
          "დადასტურება ხდება ბანკისგან. როცა გადახდა დასრულდება, აქ ავტომატურად განახლდება."}
      </p>

      <ul className="space-y-2 text-left text-xs text-muted-foreground sm:text-sm">
        <li className="flex items-start gap-2">
          <BadgeCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" />
          ბარათის მონაცემები ბანკშია დაცული — ჩვენ არ ვინახავთ.
        </li>
        <li className="flex items-start gap-2">
          <RefreshCw className="mt-0.5 size-4 shrink-0 text-primary" />
          გვერდი თავისით ამოწმებს სტატუსს ყოველ რამდენიმე წამში.
        </li>
      </ul>

      {onRefresh ? (
        <Actions className="mt-2">
          <Button
            type="button"
            variant="outline"
            className="rounded-xl border-primary/25 bg-card/80"
            disabled={isRefreshing}
            onClick={onRefresh}
          >
            {isRefreshing ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <RefreshCw className="size-4" aria-hidden />
            )}
            სტატუსის განახლება
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="rounded-xl text-muted-foreground"
            nativeButton={false}
            render={<Link href="/packages" />}
          >
            <ArrowLeft className="size-4" aria-hidden />
            პაკეტებზე
          </Button>
        </Actions>
      ) : null}
    </div>
  );
}

function Actions({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mt-8 flex flex-wrap items-center justify-center gap-3",
        className,
      )}
    >
      {children}
    </div>
  );
}

type ShellVariant = "processing" | "success" | "error" | "neutral";

const SHELL_ICON: Record<
  ShellVariant,
  { Icon: typeof CheckCircle2; className: string }
> = {
  processing: {
    Icon: CreditCard,
    className:
      "bg-linear-to-br from-primary to-sky-600 text-primary-foreground shadow-primary/30",
  },
  success: {
    Icon: CheckCircle2,
    className:
      "bg-linear-to-br from-emerald-500 to-teal-600 text-white shadow-emerald-500/30",
  },
  error: {
    Icon: XCircle,
    className:
      "bg-linear-to-br from-rose-500 to-orange-600 text-white shadow-rose-500/25",
  },
  neutral: {
    Icon: AlertCircle,
    className: "bg-muted text-muted-foreground",
  },
};

function StatusShell({
  title,
  children,
  variant = "neutral",
  showSteps = false,
}: {
  title: string;
  children: ReactNode;
  variant?: ShellVariant;
  showSteps?: boolean;
}) {
  const { Icon, className: iconClass } = SHELL_ICON[variant];

  return (
    <PackagesCatalogShell>
      <main className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-2xl flex-col items-center justify-center py-8 text-center">
        {showSteps ? (
          <PackageSelectionSteps activeIndex={2} />
        ) : null}

        <div
          className={cn(
            "mt-8 w-full rounded-[1.75rem] border border-border/60 bg-white/92 p-8 shadow-2xl backdrop-blur-sm sm:p-10 dark:bg-surface-low/95",
            variant === "success" &&
              "border-emerald-500/25 shadow-emerald-500/8",
            variant === "error" && "border-rose-500/20 shadow-rose-500/5",
            variant === "processing" && "border-primary/20 shadow-primary/10",
          )}
        >
          <div
            className={cn(
              "mx-auto flex size-14 items-center justify-center rounded-2xl shadow-lg",
              iconClass,
            )}
          >
            <Icon className="size-7" aria-hidden />
          </div>
          <h1 className="mt-5 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {title}
          </h1>
          <div className="mt-5 w-full">{children}</div>
        </div>
      </main>
    </PackagesCatalogShell>
  );
}