import { cn } from "@/lib/utils";

function Pulse({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-xl bg-muted/60",
        className,
      )}
      aria-hidden
    />
  );
}

export function TheoryCatalogPageSkeleton() {
  return (
    <div className="flex flex-col gap-10" aria-busy="true" aria-label="იტვირთება">
      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <div className="space-y-4">
          <Pulse className="h-4 w-24" />
          <Pulse className="h-7 w-64 max-w-full" />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
            {Array.from({ length: 10 }).map((_, i) => (
              <Pulse key={i} className="h-[4.5rem]" />
            ))}
          </div>
        </div>
        <Pulse className="hidden h-40 lg:block" />
      </div>

      <Pulse className="h-36 w-full rounded-3xl" />

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <div className="space-y-4">
          <Pulse className="h-4 w-20" />
          <Pulse className="h-7 w-48" />
          <ul className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <Pulse key={i} className="h-44 rounded-2xl" />
            ))}
          </ul>
        </div>
        <Pulse className="hidden h-48 lg:block" />
      </div>
    </div>
  );
}

export function TheoryTicketsGridSkeleton() {
  return (
    <ul className="grid gap-4 sm:grid-cols-2" aria-busy="true">
      {Array.from({ length: 6 }).map((_, i) => (
        <li key={i}>
          <Pulse className="h-44 rounded-2xl" />
        </li>
      ))}
    </ul>
  );
}