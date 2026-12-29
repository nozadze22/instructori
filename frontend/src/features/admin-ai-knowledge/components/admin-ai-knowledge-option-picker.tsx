"use client";

import { Check } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

type Option<T extends string> = {
  value: T;
  label: string;
  description?: string;
  icon?: LucideIcon;
};

type AdminAiKnowledgeOptionPickerProps<T extends string> = {
  label: string;
  hint?: string;
  value: T;
  onChange: (value: T) => void;
  options: readonly Option<T>[];
  columns?: 1 | 2 | 3;
};

export function AdminAiKnowledgeOptionPicker<T extends string>({
  label,
  hint,
  value,
  onChange,
  options,
  columns = 2,
}: AdminAiKnowledgeOptionPickerProps<T>) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-semibold">{label}</legend>
      {hint ? (
        <p className="text-muted-foreground text-[11px] leading-relaxed">
          {hint}
        </p>
      ) : null}
      <div
        className={cn(
          "grid gap-2",
          columns === 1 && "grid-cols-1",
          columns === 2 && "grid-cols-1 sm:grid-cols-2",
          columns === 3 && "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
        )}
      >
        {options.map((option) => {
          const selected = option.value === value;
          const Icon = option.icon;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onChange(option.value)}
              className={cn(
                "relative flex items-start gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors",
                selected
                  ? "border-primary/50 bg-primary/8 ring-1 ring-primary/25"
                  : "border-border/70 bg-background/60 hover:border-primary/30 hover:bg-muted/25",
              )}
            >
              {Icon ? (
                <span
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-lg",
                    selected
                      ? "bg-primary/15 text-primary"
                      : "bg-muted/50 text-muted-foreground",
                  )}
                >
                  <Icon className="size-4" />
                </span>
              ) : null}
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold leading-snug">
                  {option.label}
                </span>
                {option.description ? (
                  <span className="text-muted-foreground mt-0.5 block text-xs leading-relaxed">
                    {option.description}
                  </span>
                ) : null}
              </span>
              {selected ? (
                <Check className="text-primary absolute top-2.5 right-2.5 size-4" />
              ) : null}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

type ChipOption<T extends string> = { value: T; label: string };

export function AdminAiKnowledgeChipPicker<T extends string>({
  value,
  onChange,
  options,
  className,
}: {
  value: T;
  onChange: (value: T) => void;
  options: readonly ChipOption<T>[];
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap gap-2",
        className,
      )}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
              selected
                ? "border-primary/40 bg-primary text-primary-foreground shadow-sm"
                : "border-border/70 bg-background text-muted-foreground hover:border-primary/25 hover:text-foreground",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}