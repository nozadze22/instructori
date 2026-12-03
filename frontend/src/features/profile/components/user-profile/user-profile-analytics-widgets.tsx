"use client";

import {
  ClipboardCheck,
  LineChart as LineChartIcon,
  Route,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";

export function formatShortDate(value: string) {
  try {
    return new Intl.DateTimeFormat("ka-GE", {
      day: "2-digit",
      month: "short",
    }).format(new Date(value));
  } catch {
    return value;
  }
}

export function HoursProgressBar({ progress }: { progress: number }) {
  return (
    <div
      className="h-2 w-full overflow-hidden rounded-full bg-surface-low"
      role="progressbar"
      aria-valuenow={progress}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full rounded-full bg-primary transition-all duration-500"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}

export function AnalyticsPanel({
  title,
  subtitle,
  children,
  className,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex min-h-[300px] flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-b from-white to-slate-50/90 p-5 shadow-sm",
        "dark:border-white/10 dark:from-surface-container dark:to-surface-low",
        className,
      )}
    >
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      {subtitle ? (
        <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>
      ) : null}
      <div className="mt-4 flex flex-1 flex-col justify-center">{children}</div>
    </div>
  );
}

export function MistakesEmptyIllustration() {
  const barHeights = [88, 62, 72, 48, 56];
  return (
    <div className="relative overflow-hidden rounded-xl border border-dashed border-primary/25 bg-gradient-to-br from-primary/[0.06] via-white to-primary/[0.03] px-4 py-5 dark:via-surface-container">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-6 -top-6 size-24 rounded-full bg-primary/10 blur-2xl"
      />
      <div className="flex h-36 items-end justify-center gap-2 sm:gap-2.5">
        {barHeights.map((height, index) => (
          <div
            key={index}
            className="w-7 rounded-t-lg bg-gradient-to-t from-primary/35 to-primary/10 sm:w-8"
            style={{ height: `${height}%`, opacity: 0.35 + index * 0.08 }}
          />
        ))}
      </div>
      <EmptyHintCard
        icon={ClipboardCheck}
        title="ჯერ არაფერი არ არის ჩაწერილი"
        description="პირველი პრაქტიკის შემდეგ გამოჩნდება ხშირი შეცდომების ჩამონათვალი"
      />
    </div>
  );
}

export function TrendEmptyIllustration() {
  return (
    <div className="relative overflow-hidden rounded-xl border border-dashed border-primary/25 bg-gradient-to-br from-sky-500/[0.05] via-white to-primary/[0.04] px-4 py-5 dark:via-surface-container">
      <svg
        viewBox="0 0 320 120"
        className="h-32 w-full text-primary/30"
        aria-hidden
      >
        <line
          x1="24"
          y1="96"
          x2="296"
          y2="96"
          stroke="currentColor"
          strokeWidth="1"
          opacity="0.35"
        />
        <polyline
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="6 8"
          points="24,88 72,64 120,72 168,40 216,48 264,28 296,36"
        />
        {[
          [24, 88],
          [72, 64],
          [120, 72],
          [168, 40],
          [216, 48],
          [264, 28],
          [296, 36],
        ].map(([cx, cy], index) => (
          <circle
            key={index}
            cx={cx}
            cy={cy}
            r="4"
            fill="currentColor"
            opacity={0.25 + index * 0.08}
          />
        ))}
      </svg>
      <EmptyHintCard
        icon={LineChartIcon}
        title="პრაქტიკები ჯერ არ გაქვს"
        description="სესიების დაწყების შემდეგ აქ დაინახავ პროგრესის ხაზს"
      />
    </div>
  );
}

export function ReadinessEmptyGauge() {
  return (
    <div className="flex flex-col items-center">
      <div className="relative flex size-44 items-center justify-center">
        <svg className="size-full -rotate-90" viewBox="0 0 120 120" aria-hidden>
          <circle
            cx="60"
            cy="60"
            r="48"
            fill="none"
            stroke="currentColor"
            className="text-slate-200 dark:text-white/10"
            strokeWidth="10"
          />
          <circle
            cx="60"
            cy="60"
            r="48"
            fill="none"
            stroke="currentColor"
            className="text-primary/35"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray="75 226"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <div className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Sparkles className="size-4" />
          </div>
          <span className="mt-2 text-2xl font-bold tabular-nums text-muted-foreground">
            —
          </span>
        </div>
      </div>
      <p className="mt-3 max-w-[200px] text-center text-xs leading-relaxed text-muted-foreground">
        გამოცდის მზადყოფნა გამოითვლება პრაქტიკებისა და შეცდომების საფუძველზე
      </p>
    </div>
  );
}

export function EmptyHintCard({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof Route;
  title: string;
  description: string;
}) {
  return (
    <div className="mt-4 flex items-start gap-3 rounded-xl border border-white/60 bg-white/90 px-3.5 py-3 shadow-sm dark:border-white/10 dark:bg-surface-container/90">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Icon className="size-4" />
      </div>
      <div className="min-w-0">
        <p className="text-sm font-medium text-foreground">{title}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>
    </div>
  );
}

export function AnalyticsOnboardingStrip() {
  const steps = [
    {
      icon: Route,
      step: "01",
      title: "პრაქტიკა",
      text: "ინსტრუქტორთან ჩაწერილი სესია",
    },
    {
      icon: TrendingUp,
      step: "02",
      title: "ანალიზი",
      text: "ავტომატური სტატისტიკა და ტრენდი",
    },
    {
      icon: ShieldCheck,
      step: "03",
      title: "მზადყოფნა",
      text: "გამოცდისთვის მისაღწევი პროგნოზი",
    },
  ] as const;

  return (
    <div className="mb-5 grid gap-3 sm:grid-cols-3">
      {steps.map(({ icon: Icon, step, title, text }) => (
        <div
          key={step}
          className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white/90 px-4 py-4 shadow-sm dark:border-white/10 dark:bg-surface-container/80"
        >
          <span className="text-[10px] font-bold tracking-widest text-primary/70">
            {step}
          </span>
          <div className="mt-2 flex items-start gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Icon className="size-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">{title}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{text}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}