import { Car, Check } from "lucide-react";

import { cn } from "@/lib/utils";

type TheoryCatalogReadinessRingProps = {
  percent: number;
  className?: string;
};

/** ილუსტრაცია გამოცდის მზეობისთვის — მანქანის ხატულა, პროგრესი მხოლოდ რგოლზე (არა პროცენტით ცენტრში). */
export function TheoryCatalogReadinessRing({
  percent,
  className,
}: TheoryCatalogReadinessRingProps) {
  const clamped = Math.min(100, Math.max(0, Math.round(percent)));
  const ready = clamped >= 100;
  const r = 26;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className={cn(
        "relative flex size-[4.5rem] shrink-0 items-center justify-center sm:size-20",
        className,
      )}
    >
      {ready ? (
        <div
          className="pointer-events-none absolute inset-1 rounded-full bg-emerald-400/25 blur-md"
          aria-hidden
        />
      ) : null}
      <svg
        className="absolute inset-0 size-full -rotate-90"
        viewBox="0 0 64 64"
        aria-hidden
      >
        <circle
          className="text-slate-200/90 dark:text-white/10"
          cx="32"
          cy="32"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
        />
        <circle
          className={cn(
            "transition-[stroke-dashoffset] duration-700 ease-out",
            ready ? "text-emerald-500" : "text-primary/70",
          )}
          cx="32"
          cy="32"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          strokeWidth="4"
        />
      </svg>
      <div
        className={cn(
          "relative flex size-[3.25rem] items-center justify-center rounded-2xl bg-linear-to-br shadow-inner ring-1 sm:size-14",
          ready
            ? "from-emerald-500/15 via-sky-500/10 to-primary/5 text-emerald-600 ring-emerald-500/20 dark:text-emerald-400"
            : "from-sky-500/15 via-card to-sky-400/5 text-sky-brand ring-sky-500/15",
        )}
      >
        <Car className="size-7 sm:size-8" strokeWidth={1.65} aria-hidden />
        {ready ? (
          <span className="absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full bg-emerald-500 text-white shadow-md ring-2 ring-background">
            <Check className="size-3" strokeWidth={3} aria-hidden />
          </span>
        ) : null}
      </div>
      <span className="sr-only">მზადობა: {clamped} პროცენტი</span>
    </div>
  );
}