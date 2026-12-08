"use client";

import Link from "next/link";
import { CheckCircle2, FlaskConical, Package } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  formatPackageDuration,
} from "@/features/payments/components/package-plan-catalog-ui";
import { readDemoActivePackage } from "@/features/bank-demo/lib/demo-active-package";
import { useGetMe } from "@/features/auth/login/hooks/login";

export function BankDemoProfileActivation() {
  const { data: me } = useGetMe();
  const pkg =
    me?.bankDemoAccessEnabled === true ? readDemoActivePackage() : null;

  if (!me?.bankDemoAccessEnabled || !pkg) {
    return null;
  }

  return (
    <section className="mb-8 overflow-hidden rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 via-white to-primary/[0.06] shadow-lg shadow-emerald-500/10 ring-1 ring-emerald-500/15 dark:from-emerald-500/10 dark:via-surface-low dark:to-primary/10">
      <div className="flex flex-col gap-4 border-b border-emerald-500/15 bg-emerald-500/8 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3 text-left">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="size-6" aria-hidden />
          </span>
          <div>
            <p className="flex items-center gap-2 text-xs font-semibold tracking-wide text-emerald-800 uppercase dark:text-emerald-200">
              <FlaskConical className="size-3.5" aria-hidden />
              დემო პაკეტი აქტიურია
            </p>
            <h2 className="mt-1 text-lg font-bold tracking-tight text-foreground">
              {pkg.serviceName}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              ბანკის პარტნიორს აჩვენებთ, როგორ გამოჩნდება აქტიური პაკეტი პროფილზე.
              რეალური entitlement არ შეიქმნა.
            </p>
          </div>
        </div>
        <span className="inline-flex w-fit items-center rounded-full border border-emerald-500/35 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-800 dark:text-emerald-100">
          Demo · აქტიური
        </span>
      </div>

      <dl className="grid gap-3 px-5 py-4 text-sm sm:grid-cols-3">
        <div className="rounded-xl border border-border/60 bg-white/80 px-3 py-2.5 dark:bg-surface-container/80">
          <dt className="text-xs text-muted-foreground">ვადა</dt>
          <dd className="mt-0.5 font-semibold">
            {formatPackageDuration(pkg.durationDays)}
          </dd>
        </div>
        <div className="rounded-xl border border-border/60 bg-white/80 px-3 py-2.5 dark:bg-surface-container/80">
          <dt className="text-xs text-muted-foreground">შეკვეთა</dt>
          <dd className="mt-0.5 font-mono text-xs font-semibold">
            {pkg.orderReference}
          </dd>
        </div>
        <div className="rounded-xl border border-primary/20 bg-primary/5 px-3 py-2.5">
          <dt className="text-xs text-muted-foreground">გადახდილი (დემო)</dt>
          <dd className="mt-0.5 text-xl font-extrabold tabular-nums text-primary">
            ₾{pkg.priceGel}
          </dd>
        </div>
      </dl>

      <div className="flex flex-wrap gap-2 border-t border-border/60 bg-muted/20 px-5 py-3">
        <Button
          size="sm"
          variant="outline"
          className="rounded-lg"
          nativeButton={false}
          render={<Link href="/packages" />}
        >
          <Package className="size-4" aria-hidden />
          სხვა პაკეტის დემო
        </Button>
      </div>
    </section>
  );
}