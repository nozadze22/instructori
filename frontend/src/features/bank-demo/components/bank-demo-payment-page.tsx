"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Loader2,
  Lock,
  Shield,
  XCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import {
  completeBankDemoSession,
  fetchBankDemoPaymentSession,
} from "@/features/bank-demo/api/bank-demo";
import {
  PageEyebrow,
  PageFrame,
  PageHeader,
} from "@/features/instructor/components/page-frame";
import {
  CheckoutEmptyState,
  CheckoutSummarySkeleton,
  formatPackageDuration,
  PackageSelectionSteps,
  PackagesCatalogShell,
} from "@/features/payments/components/package-plan-catalog-ui";
import { cn } from "@/lib/utils";

type Props = {
  sessionId: string;
};

function DemoPayShell({ children }: { children: ReactNode }) {
  return (
    <PackagesCatalogShell>
      <PageFrame ambient={false}>{children}</PageFrame>
    </PackagesCatalogShell>
  );
}

export function BankDemoPaymentPage({ sessionId }: Props) {
  const router = useRouter();

  const payment = useQuery({
    queryKey: ["bank-demo", "payment", sessionId],
    queryFn: () => fetchBankDemoPaymentSession(sessionId),
    retry: false,
  });

  const complete = useMutation({
    mutationFn: (outcome: "success" | "failure") => {
      if (!payment.data?.completionToken) {
        throw new Error("დემო სესია არ არის ხელმისაწვდომი");
      }
      return completeBankDemoSession(sessionId, {
        outcome,
        completionToken: payment.data.completionToken,
      });
    },
    onSuccess: (result) => {
      router.push(result.resultPath);
    },
  });

  if (payment.isLoading) {
    return (
      <DemoPayShell>
        <CheckoutSummarySkeleton />
      </DemoPayShell>
    );
  }

  if (payment.isError || !payment.data) {
    return (
      <DemoPayShell>
        <CheckoutEmptyState
          message={
            payment.error instanceof Error
              ? payment.error.message
              : "გადახდის დემო ვერ ჩაიტვირთა"
          }
          action={
            <Button
              variant="outline"
              className="rounded-xl"
              nativeButton={false}
              render={<Link href="/packages" />}
            >
              პაკეტებზე დაბრუნება
            </Button>
          }
        />
      </DemoPayShell>
    );
  }

  const { session } = payment.data;
  const duration = formatPackageDuration(session.durationDays);

  return (
    <DemoPayShell>
      <div className="mx-auto max-w-3xl text-center">
        <PageHeader
          className="flex-col items-center text-center sm:items-center"
          eyebrow={
            <PageEyebrow icon={<Building2 className="size-3.5" />}>
              ბანკის გადახდა · დემო
            </PageEyebrow>
          }
          title="სატესტო გადახდა"
          description="დემო რეჟიმი — რეალური თანხა არ ჩამოგეჭრებათ. ეს გვერდი ბანკის პორტალის ვიზუალური ანალოგიაა."
        />
        <PackageSelectionSteps activeIndex={3} />
      </div>

      <div className="mx-auto mt-10 w-full max-w-lg">
        <article className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl shadow-slate-900/12 ring-1 ring-black/5 dark:border-white/10 dark:bg-surface-low dark:shadow-black/40">
          {/* Bank header strip */}
          <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-sky-950 px-6 py-5 text-white">
            <div className="pointer-events-none absolute -top-8 -right-8 size-32 rounded-full bg-sky-400/20 blur-2xl" />
            <div className="pointer-events-none absolute bottom-0 left-1/4 size-24 rounded-full bg-white/5 blur-xl" />
            <div className="relative flex items-start justify-between gap-4">
              <div className="text-left">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-widest text-sky-200/90 uppercase">
                  <Lock className="size-3" aria-hidden />
                  უსაფრთხო გადახდა
                </p>
                <p className="mt-1 text-lg font-bold tracking-tight">
                  Bank of Georgia
                </p>
                <p className="text-xs text-slate-300">დემო ინტერფეისი</p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/20 px-2.5 py-1 text-[10px] font-bold tracking-wide text-amber-100 uppercase">
                Demo
              </span>
            </div>
          </div>

          <div className="space-y-6 px-6 py-6 sm:px-8 sm:py-7">
            <PaymentStatusBadge pending={complete.isPending} />

            <dl className="space-y-0 divide-y divide-border/70 rounded-xl border border-border/60 bg-slate-50/80 dark:bg-surface-container/50">
              <DetailRow label="მერჩანტი" value="Instructorebi" />
              <DetailRow label="პაკეტი" value={session.serviceName} emphasize />
              <DetailRow label="ვადა" value={duration} />
              <DetailRow
                label="შეკვეთის ნომერი"
                value={session.orderReference}
                mono
              />
            </dl>

            <div className="rounded-xl border border-primary/20 bg-gradient-to-br from-primary/[0.06] to-sky-500/[0.08] px-5 py-4 text-center">
              <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                გადასახდელი თანხა
              </p>
              <p className="mt-1 flex items-baseline justify-center gap-2 tabular-nums">
                <span className="text-4xl font-extrabold tracking-tight text-foreground">
                  ₾{session.priceGel}
                </span>
                <span className="text-sm font-medium text-muted-foreground">
                  GEL
                </span>
              </p>
            </div>

            <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-center text-xs leading-relaxed text-amber-950 dark:text-amber-100">
              ეს სიმულაციაა პარტნიორის ჩვენებისთვის. „წარმატებული გადახდა“ არ
              ქმნის რეალურ ტრანზაქციას და არ აქტიურდებს პაკეტს.
            </p>

            <div className="grid gap-3">
              <Button
                type="button"
                size="lg"
                className="h-12 w-full rounded-xl bg-emerald-600 text-base font-semibold shadow-lg shadow-emerald-600/25 hover:bg-emerald-600/90"
                disabled={complete.isPending}
                onClick={() => complete.mutate("success")}
              >
                {complete.isPending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : (
                  <CheckCircle2 className="size-4" aria-hidden />
                )}
                წარმატებული დემო გადახდა
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="h-11 w-full rounded-xl border-border/80"
                disabled={complete.isPending}
                onClick={() => complete.mutate("failure")}
              >
                <XCircle className="size-4 text-muted-foreground" aria-hidden />
                გადახდის უარყოფა (დემო)
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="h-10 w-full rounded-xl text-muted-foreground"
                nativeButton={false}
                render={
                  <Link href={`/bank-demo/checkout/${session.id}`} />
                }
              >
                <ArrowLeft className="size-4" aria-hidden />
                შეკვეთის შეჯამებაზე დაბრუნება
              </Button>
            </div>

            {complete.isError ? (
              <p className="text-center text-sm text-destructive">
                {complete.error instanceof Error
                  ? complete.error.message
                  : "სიმულაცია ვერ შესრულდა"}
              </p>
            ) : null}

            <p className="flex items-center justify-center gap-2 text-center text-[11px] text-muted-foreground">
              <Shield className="size-3.5 shrink-0 text-primary/70" aria-hidden />
              დემო რეჟიმი · SSL იმიტაცია · Instructorebi
            </p>
          </div>
        </article>
      </div>
    </DemoPayShell>
  );
}

function DetailRow({
  label,
  value,
  emphasize,
  mono,
}: {
  label: string;
  value: string;
  emphasize?: boolean;
  mono?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          "text-end font-medium text-foreground",
          emphasize && "font-semibold",
          mono && "font-mono text-xs",
        )}
      >
        {value}
      </dd>
    </div>
  );
}

function PaymentStatusBadge({ pending }: { pending: boolean }) {
  return (
    <div className="flex items-center justify-center">
      <span
        className={cn(
          "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium",
          pending
            ? "border-primary/30 bg-primary/10 text-primary"
            : "border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-200",
        )}
      >
        <span className="relative flex size-2">
          {!pending ? (
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-amber-400 opacity-60" />
          ) : null}
          <span
            className={cn(
              "relative inline-flex size-2 rounded-full",
              pending ? "bg-primary" : "bg-amber-500",
            )}
          />
        </span>
        {pending ? "მუშავდება..." : "სტატუსი: მოლოდინში"}
      </span>
    </div>
  );
}