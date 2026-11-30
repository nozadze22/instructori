import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function RouteDetailSkeleton({
  embedded,
  className,
}: {
  embedded?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn("space-y-8", !embedded && "py-10", className)}
      aria-busy
      aria-label="Loading route"
    >
      <div className="space-y-3">
        <Skeleton className="h-4 w-32 rounded-md bg-white/8" />
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-6 w-24 rounded-full bg-white/8" />
          <Skeleton className="h-6 w-28 rounded-full bg-emerald-500/10" />
        </div>
        <Skeleton className="h-10 w-[min(100%,28rem)] rounded-lg bg-white/10 md:h-12" />
        <Skeleton className="h-4 w-full max-w-2xl rounded-md bg-white/8" />
        <Skeleton className="h-4 w-4/5 max-w-xl rounded-md bg-white/8" />
        <div className="flex flex-wrap gap-3 pt-1">
          <Skeleton className="h-9 w-28 rounded-xl bg-primary/15" />
          <Skeleton className="h-4 w-20 rounded-md bg-white/8" />
          <Skeleton className="h-4 w-24 rounded-md bg-white/8" />
        </div>
      </div>

      <Skeleton className="h-90 w-full rounded-2xl bg-surface-lowest ring-1 ring-white/10 md:h-105" />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 rounded-[1.75rem] border border-white/10 bg-surface-low/40 p-5 ring-1 ring-white/10 md:p-7 lg:col-span-7">
          <div className="flex items-center justify-between">
            <Skeleton className="h-4 w-28 rounded-md bg-primary/20" />
            <Skeleton className="h-4 w-16 rounded-md bg-white/8" />
          </div>
          <Skeleton className="h-20 w-full rounded-2xl bg-white/6" />
          <Skeleton className="h-8 w-full rounded-xl bg-white/8" />
          <div className="flex gap-2">
            <Skeleton className="h-11 w-44 rounded-2xl bg-primary/25" />
            <Skeleton className="h-11 w-24 rounded-2xl bg-white/8" />
            <Skeleton className="h-11 w-32 rounded-2xl bg-white/8" />
          </div>
        </div>
        <div className="space-y-3 lg:col-span-5">
          <div className="flex items-center justify-between">
            <Skeleton className="h-6 w-36 rounded-md bg-white/10" />
            <Skeleton className="h-4 w-12 rounded-md bg-white/8" />
          </div>
          <Skeleton className="h-10 w-full rounded-xl bg-white/8" />
          <div className="space-y-2 rounded-2xl border border-white/8 p-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton
                key={i}
                className="h-14 w-full rounded-xl bg-white/6"
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}