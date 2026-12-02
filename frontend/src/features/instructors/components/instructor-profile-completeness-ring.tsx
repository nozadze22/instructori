"use client";

type InstructorProfileCompletenessRingProps = {
  percent: number;
  size?: "sm" | "md";
};

export function InstructorProfileCompletenessRing({
  percent,
  size = "md",
}: InstructorProfileCompletenessRingProps) {
  const clamped = Math.min(100, Math.max(0, percent));
  const radius = 18;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  const box = size === "sm" ? "size-14" : "size-[4.5rem]";
  const text = size === "sm" ? "text-xs" : "text-sm";

  return (
    <div
      className={`relative flex ${box} shrink-0 items-center justify-center`}
      aria-label={`პროფილის სრულყოფა ${clamped} პროცენტი`}
    >
      <svg
        className="absolute inset-0 size-full -rotate-90"
        viewBox="0 0 44 44"
        aria-hidden
      >
        <circle
          cx="22"
          cy="22"
          r={radius}
          fill="none"
          className="stroke-surface-container-highest"
          strokeWidth="3.5"
        />
        <circle
          cx="22"
          cy="22"
          r={radius}
          fill="none"
          className="stroke-primary transition-[stroke-dashoffset] duration-500"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <span className={`font-bold tabular-nums text-on-surface ${text}`}>
        {clamped}%
      </span>
    </div>
  );
}