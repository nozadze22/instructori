"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  CheckCircle2,
  FlaskConical,
  Loader2,
  Package,
  RotateCcw,
  UserRound,
  XCircle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { fetchBankDemoSession } from "@/features/bank-demo/api/bank-demo";
import { saveDemoActivePackage } from "@/features/bank-demo/lib/demo-active-package";
import {
  formatPackageDuration,
  PackagesCatalogShell,
} from "@/features/payments/components/package-plan-catalog-ui";
import { PageEyebrow, PageFrame } from "@/features/instructor/components/page-frame";
import { cn } from "@/lib/utils";

const REDIRECT_SECONDS = 6;

type Props = {
  variant: "success" | "failure";
  sessionId?: string;
};

export function BankDemoResultPage({ variant, sessionId }: Props) {
  const router = useRouter();
  const success = variant === "success";
  const [secondsLeft, setSecondsLeft] = useState(REDIRECT_SECONDS);
  const [redirectPaused, setRedirectPaused] = useState(false);

  const sessionQuery = useQuery({
    queryKey: ["bank-demo", "session", sessionId],
    queryFn: () => fetchBankDemoSession(sessionId!),
    enabled: Boolean(sessionId),
  });

  const session = sessionQuery.data?.session;

  useEffect(() => {
    if (!success || !session || session.status !== "DEMO_SUCCESS") return;
    saveDemoActivePackage(session);
  }, [success, session]);

  const demoActivated =
    Boolean(session) && session?.status === "DEMO_SUCCESS";

  useEffect(() => {
    if (!success || redirectPaused || !demoActivated) return;
    if (secondsLeft <= 0) {
      router.replace("/profile");
      return;
    }
    const timer = window.setTimeout(() => {
      setSecondsLeft((value) => value - 1);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [demoActivated, redirectPaused, router, secondsLeft, success]);

  const shortSessionId =
    sessionId && sessionId.length > 12
      ? `${sessionId.slice(0, 8)}…${sessionId.slice(-4)}`
      : sessionId;

  return (
    <PackagesCatalogShell>
      <PageFrame ambient={false}>
        <div className="mx-auto flex min-h-[50vh] max-w-lg flex-col items-center justify-center py-6 text-center">
          <div
            className={cn(
              "relative flex size-20 items-center justify-center rounded-2xl shadow-lg ring-1",
              success
                ? "bg-emerald-500/12 text-emerald-600 ring-emerald-500/25 dark:text-emerald-400"
                : "bg-rose-500/12 text-rose-600 ring-rose-500/25 dark:text-rose-400",
            )}
          >
            {success ? (
              <>
                <span className="absolute inset-0 animate-ping rounded-2xl bg-emerald-400/20" />
                <CheckCircle2
                  className="relative size-10"
                  strokeWidth={2}
                  aria-hidden
                />
              </>
            ) : (
              <XCircle className="size-10" strokeWidth={2} aria-hidden />
            )}
          </div>

          <div className="mt-6">
            <PageEyebrow icon={<FlaskConical className="size-3.5" />}>
              დემო რეჟიმი
            </PageEyebrow>
          </div>

          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            {success
              ? "დემო პაკეტი გააქტიურდა"
              : "გადახდა უარყოფილია"}
          </h1>

          <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
            {success
              ? "პარტნიორის ჩვენებისთვის პაკეტი გამოჩნდება თქვენს პროფილზე. რეალური თანხა არ ჩამოგეჭრათ და სისტემაში ნამდვილი entitlement არ შეიქმნა."
              : "დემო რეჟიმში გადახდა უარყოფილია — რეალური შეკვეთა და პაკეტი არ შეიცვალა."}
          </p>

          {success && demoActivated && !redirectPaused ? (
            <p className="mt-4 rounded-full border border-primary/25 bg-primary/8 px-4 py-2 text-sm text-foreground">
              პროფილზე გადასვლა{" "}
              <span className="font-bold tabular-nums text-primary">
                {secondsLeft}
              </span>{" "}
              წამში...
            </p>
          ) : null}

          {sessionId && sessionQuery.isLoading ? (
            <p className="mt-6 flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden />
              სესიის დეტალები იტვირთება...
            </p>
          ) : session ? (
            <article className="mt-8 w-full overflow-hidden rounded-2xl border border-emerald-500/25 bg-white/90 text-left shadow-md ring-1 ring-emerald-500/10 dark:bg-surface-container/90">
              <p className="border-b border-emerald-500/15 bg-emerald-500/8 px-4 py-2 text-xs font-semibold tracking-wide text-emerald-800 uppercase dark:text-emerald-200">
                დემო პაკეტი · აქტიური
              </p>
              <dl className="space-y-3 px-4 py-4 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-muted-foreground">პაკეტი</dt>
                  <dd className="text-right font-semibold text-foreground">
                    {session.serviceName}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-muted-foreground">ვადა</dt>
                  <dd className="text-right text-foreground">
                    {formatPackageDuration(session.durationDays)}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-muted-foreground">შეკვეთის ნომერი</dt>
                  <dd className="font-mono text-xs text-foreground">
                    {session.orderReference}
                  </dd>
                </div>
                <div className="rounded-xl border border-primary/15 bg-primary/5 px-3 py-3">
                  <p className="text-xs font-medium text-muted-foreground">
                    დემო თანხა (არ ჩამოგეჭრებათ)
                  </p>
                  <p className="mt-0.5 text-3xl font-extrabold tabular-nums text-primary">
                    ₾{session.priceGel}
                  </p>
                </div>
              </dl>
            </article>
          ) : null}

          {shortSessionId ? (
            <p className="mt-4 font-mono text-[11px] text-muted-foreground">
              სესია: {shortSessionId}
            </p>
          ) : null}

          <div className="mt-8 flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
            {success ? (
              <Button
                size="lg"
                className="h-11 w-full rounded-xl shadow-md shadow-primary/15 sm:w-auto sm:min-w-[12rem]"
                nativeButton={false}
                render={<Link href="/profile" />}
                onClick={() => setRedirectPaused(true)}
              >
                <UserRound className="size-4" aria-hidden />
                პროფილზე ნახვა
                <ArrowRight className="size-4" aria-hidden />
              </Button>
            ) : null}
            <Button
              size="lg"
              variant={success ? "outline" : "default"}
              className="h-11 w-full rounded-xl sm:w-auto sm:min-w-[12rem]"
              nativeButton={false}
              render={<Link href="/packages" />}
            >
              {success ? (
                <RotateCcw className="size-4" aria-hidden />
              ) : (
                <Package className="size-4" aria-hidden />
              )}
              სხვა პაკეტის დემო
            </Button>
          </div>

          {success ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="mt-3 text-muted-foreground"
              onClick={() => setRedirectPaused(true)}
            >
              ავტომატური გადამისამართების გაჩერება
            </Button>
          ) : null}
        </div>
      </PageFrame>
    </PackagesCatalogShell>
  );
}