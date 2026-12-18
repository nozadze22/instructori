import { cn } from "@/lib/utils";

type TheoryCatalogReadinessRingProps = {
  percent: number;
  className?: string;
};

export function TheoryCatalogReadinessRing({
  percent,
  className,
}: TheoryCatalogReadinessRingProps) {
  const clamped = Math.min(100, Math.max(0, Math.round(percent)));
  const r = 23;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className={cn(
        "relative flex size-14 shrink-0 items-center justify-center",
        className,
      )}
    >
      <svg
        className="size-14 -rotate-90"
        viewBox="0 0 56 56"
        aria-hidden
      >
        <circle
          className="text-surface-high"
          cx="28"
          cy="28"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="5"
        />
        <circle
          className="text-green-vibrant"
          cx="28"
          cy="28"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          strokeWidth="5"
        />
      </svg>
      <span className="absolute text-sm font-bold tabular-nums text-foreground">
        {clamped}%
      </span>
    </div>
  );
}