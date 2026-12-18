"use client";

import type { LucideIcon } from "lucide-react";

import type { LicenseCategoryId } from "@/features/quizzes/license-category";
import { cn } from "@/lib/utils";

export type GroupedExamVariantOption = {
  id: LicenseCategoryId;
  label: string;
  detail: string;
  Icon: LucideIcon;
};

type GroupedExamVariantToggleProps = {
  value: LicenseCategoryId;
  options: GroupedExamVariantOption[];
  groupAriaLabel: string;
  onChange: (next: LicenseCategoryId) => void;
  className?: string;
};

export function GroupedExamVariantToggle({
  value,
  options,
  groupAriaLabel,
  onChange,
  className,
}: GroupedExamVariantToggleProps) {
  return (
    <div
      className={cn("flex min-w-0 flex-col gap-1.5", className)}
      role="group"
      aria-label={groupAriaLabel}
    >
      <span className="text-xs font-medium text-muted-foreground">
        გამოცდის ტიპი
      </span>
      <div className="flex min-w-0 gap-1.5 rounded-xl border border-border/70 bg-card/80 p-1">
        {options.map((opt) => {
          const selected = opt.id === value;
          const Icon = opt.Icon;
          return (
            <button
              key={opt.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(opt.id)}
              className={cn(
                "flex min-w-0 flex-1 flex-col items-center gap-1 rounded-lg px-2 py-2 text-center transition",
                selected &&
                  "bg-primary-container text-on-primary-container shadow-sm ring-1 ring-primary/20",
                !selected && "text-muted-foreground hover:bg-muted/40",
              )}
            >
              <Icon
                className={cn(
                  "size-4 shrink-0",
                  selected && "text-on-primary-container",
                  !selected && "text-primary/75",
                )}
                aria-hidden
              />
              <span className="text-sm font-bold">{opt.label}</span>
              <span className="text-[10px] leading-tight opacity-90">
                {opt.detail}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}