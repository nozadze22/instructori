import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export function UserProfileMetaBadge({
  icon: Icon,
  label,
  href,
  dimmed,
}: {
  icon: LucideIcon;
  label: string;
  href?: string;
  dimmed?: boolean;
}) {
  const className = cn(
    "inline-flex max-w-full items-center gap-1.5 rounded-lg bg-surface-container px-3 py-1.5 text-sm",
    dimmed ? "text-on-surface-variant" : "text-on-surface",
  );
  const inner = (
    <>
      <Icon className="size-4 shrink-0 text-primary" aria-hidden />
      <span className="truncate">{label}</span>
    </>
  );
  if (href) {
    return (
      <a
        href={href}
        className={cn(className, "transition-colors hover:bg-surface-container-high")}
      >
        {inner}
      </a>
    );
  }
  return <span className={className}>{inner}</span>;
}