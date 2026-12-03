import { cn } from "@/lib/utils";

export const HOURS_GOAL = 40;

export const profileInputClass = cn(
  "h-11 rounded-xl border border-slate-200/90 bg-white px-3.5 text-sm text-foreground shadow-[inset_0_1px_2px_rgb(0_0_0_/_4%)]",
  "ring-1 ring-slate-900/[0.04] transition-[border-color,box-shadow]",
  "placeholder:text-muted-foreground/60",
  "focus-visible:border-primary/50 focus-visible:ring-2 focus-visible:ring-primary/15",
  "read-only:border-slate-200/80 read-only:bg-slate-50/90 read-only:text-foreground read-only:shadow-none",
  "dark:border-white/15 dark:bg-surface-container dark:ring-white/5",
  "dark:read-only:border-white/12 dark:read-only:bg-surface-container/80",
);

export const profileTextareaClass = cn(
  "min-h-28 rounded-xl border border-slate-200/90 bg-white px-3.5 py-3 text-sm text-foreground shadow-[inset_0_1px_2px_rgb(0_0_0_/_4%)]",
  "ring-1 ring-slate-900/[0.04] transition-[border-color,box-shadow]",
  "placeholder:text-muted-foreground/60",
  "focus-visible:border-primary/50 focus-visible:ring-2 focus-visible:ring-primary/15",
  "dark:border-white/15 dark:bg-surface-container dark:ring-white/5",
);