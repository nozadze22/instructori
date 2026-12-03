import {
  ClipboardCheck,
  Clock3,
  Route,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { HOURS_GOAL } from "@/features/profile/components/user-profile/user-profile-styles";

type PracticeStats = {
  completedCount?: number;
  readiness?: number | null;
  totalHours?: number;
  averageMistakes?: number | null;
  totalMistakes?: number;
};

export function UserProfileStatsGrid({
  practiceStats,
}: {
  practiceStats?: PracticeStats;
}) {
  const stats: {
    label: string;
    value: string;
    hint: string;
    icon: LucideIcon;
  }[] = [
    {
      label: "გავლილი სიმულაციები",
      value:
        (practiceStats?.completedCount ?? 0) > 0
          ? String(practiceStats?.completedCount)
          : "—",
      hint:
        (practiceStats?.completedCount ?? 0) > 0
          ? "დასრულებული პრაქტიკები"
          : "ისტორია მალე გამოჩნდება",
      icon: Route,
    },
    {
      label: "გამოცდის მზადყოფნა",
      value:
        practiceStats?.readiness != null
          ? `${practiceStats.readiness}%`
          : "—",
      hint:
        practiceStats?.readiness != null
          ? "სესიებისა და შეცდომების მიხედვით"
          : "მონაცემი ჯერ არ არის",
      icon: ShieldCheck,
    },
    {
      label: "საათები საჭესთან",
      value:
        (practiceStats?.totalHours ?? 0) > 0
          ? `${practiceStats?.totalHours?.toFixed(1)} საათი`
          : "—",
      hint: `მიზანი: ${HOURS_GOAL} საათი`,
      icon: Clock3,
    },
    {
      label: "საშუალო შეცდომა",
      value:
        practiceStats?.averageMistakes != null
          ? String(practiceStats.averageMistakes)
          : "—",
      hint:
        (practiceStats?.totalMistakes ?? 0) > 0
          ? `სულ ${practiceStats?.totalMistakes} შეცდომა`
          : "შედეგები მალე გამოჩნდება",
      icon: ClipboardCheck,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat) => {
        const Icon = stat.icon;
        const isEmpty = stat.value === "—";
        return (
          <div
            key={stat.label}
            className={cn(
              "flex min-h-36 flex-col justify-between rounded-2xl border p-5 shadow-sm backdrop-blur-sm",
              isEmpty
                ? "border-dashed border-slate-300/90 bg-gradient-to-br from-white to-slate-50/90 dark:border-white/15 dark:from-surface-low dark:to-surface-container/40"
                : "border-slate-200/80 bg-white/95 dark:border-white/10 dark:bg-surface-low/90",
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm font-medium text-muted-foreground">
                {stat.label}
              </span>
              <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon className="size-4" />
              </span>
            </div>
            <div>
              <p
                className={cn(
                  "text-3xl font-bold leading-none tracking-tight",
                  isEmpty ? "text-muted-foreground/70" : "text-foreground",
                )}
              >
                {stat.value}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                {stat.hint}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}