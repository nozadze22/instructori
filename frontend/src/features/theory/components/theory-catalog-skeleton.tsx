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
    <div
      className="flex flex-col gap-8"
      aria-busy="true"
      aria-label="იტვირთება"
    >
      <Pulse className="h-44 w-full rounded-xl md:h-52" />

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <LicensePillsSkeleton />
        <Pulse className="h-10 w-full max-w-xs rounded-lg" />
      </div>

      <TheoryTicketsGridSkeleton />
      <div className="grid gap-4 md:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Pulse key={i} className="h-24 rounded-xl" />
        ))}
      </div>
    </div>
  );
}

function LicensePillsSkeleton() {
  return (
    <div className="flex gap-2 overflow-hidden">
      {Array.from({ length: 5 }).map((_, i) => (
        <Pulse key={i} className="h-9 w-24 shrink-0 rounded-full" />
      ))}
    </div>
  );
}

export function TheoryTicketsGridSkeleton() {
  return (
    <ul
      className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2 md:gap-5 lg:grid-cols-3"
      aria-busy="true"
    >
      {Array.from({ length: 6 }).map((_, i) => (
        <li key={i} className="flex">
          <Pulse className="min-h-[20.5rem] w-full rounded-[1.65rem]" />
        </li>
      ))}
    </ul>
  );
}