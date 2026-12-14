import { Info } from "lucide-react";

import { cn } from "@/lib/utils";

export function TheoryCatalogAside({
  title,
  items,
  className,
}: {
  title: string;
  items: readonly string[];
  className?: string;
}) {
  return (
    <aside
      className={cn(
        "rounded-2xl border border-border/60 bg-muted/25 p-4 text-sm shadow-sm",
        className,
      )}
    >
      <p className="flex items-center gap-2 font-semibold text-foreground">
        <Info className="size-4 shrink-0 text-primary" aria-hidden />
        {title}
      </p>
      <ul className="mt-3 space-y-2.5 text-muted-foreground">
        {items.map((line) => (
          <li key={line} className="flex gap-2 leading-relaxed">
            <span
              className="mt-2 size-1.5 shrink-0 rounded-full bg-primary/70"
              aria-hidden
            />
            <span>{line}</span>
          </li>
        ))}
      </ul>
    </aside>
  );
}