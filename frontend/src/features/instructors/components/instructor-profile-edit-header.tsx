"use client";

import Link from "next/link";
import { ArrowUpRight, Copy, Eye, KeyRound, Pencil } from "lucide-react";

import { Button } from "@/components/ui/button";
import { InstructorProfileBreadcrumbs } from "@/features/instructors/components/instructor-profile-breadcrumbs";
import { InstructorProfileCompletenessRing } from "@/features/instructors/components/instructor-profile-completeness-ring";
import { getInstructorProfileBreadcrumbs } from "@/features/instructors/lib/instructor-profile-breadcrumbs";
import { cn } from "@/lib/utils";

type InstructorProfileEditHeaderProps = {
  completenessPercent: number;
  instructorCode: string | null;
  isCodePending?: boolean;
  onCopyCode: () => void;
  onCreateCode: () => void;
  onRegenerateCode: () => void;
};

export function InstructorProfileEditHeader({
  completenessPercent,
  instructorCode,
  isCodePending = false,
  onCopyCode,
  onCreateCode,
  onRegenerateCode,
}: InstructorProfileEditHeaderProps) {
  const needsWork = completenessPercent < 100;
  const breadcrumbs = getInstructorProfileBreadcrumbs("edit", "") ?? [];

  return (
    <section className="mb-6 overflow-hidden rounded-2xl border border-white/10 bg-surface-container-low shadow-sm ring-1 ring-white/5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 px-4 py-3 sm:px-6">
        <InstructorProfileBreadcrumbs items={breadcrumbs} variant="toolbar" />
        <div className="flex shrink-0 flex-wrap items-center gap-2">
        <Link
          href="/profile/settings"
          className={cn(
            "inline-flex h-10 items-center justify-center gap-2 rounded-xl px-3 text-sm font-medium",
            "text-on-surface-variant transition-colors hover:text-primary",
          )}
        >
          ანგარიში
        </Link>
        <Link
          href="/profile"
          className={cn(
            "inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold",
            "border border-white/12 bg-surface-container text-on-surface",
            "transition-colors hover:border-primary/35 hover:bg-primary/10 hover:text-primary",
          )}
        >
          <Eye className="size-4 shrink-0" aria-hidden />
          <span>საჯარო ხელი</span>
          <ArrowUpRight className="size-3.5 shrink-0 opacity-80" aria-hidden />
        </Link>
        </div>
      </div>

      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15">
            <Pencil className="size-5" />
          </span>
          <div className="min-w-0 space-y-0.5">
            <p className="text-sm font-semibold text-on-surface">
              პროფილის რედაქტირება
            </p>
            <p className="max-w-xl text-xs leading-relaxed text-on-surface-variant sm:text-sm">
              {needsWork
                ? "ცვლილებები იკვეთება საჯაროდ — მარჯვენიდან სიიდან გადადი შესავსებ ველებზე."
                : "პროფილი საკმარისად შევსებულია; სტუდენტები ხედავენ იგივე ვერსიას."}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3 self-start sm:self-center">
          <p className="hidden text-right text-xs text-on-surface-variant sm:block">
            სრულყოფა
          </p>
          <InstructorProfileCompletenessRing
            percent={completenessPercent}
            size="sm"
          />
        </div>
      </div>

      <div
        id="profile-instructor-code"
        className="scroll-mt-24 flex flex-col gap-3 border-t border-white/8 bg-primary/[0.04] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6"
      >
        <div className="flex min-w-0 items-start gap-2">
          <KeyRound className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          <div>
            <p className="text-xs font-semibold text-on-surface">ინსტრუქტორის კოდი</p>
            <p className="text-[11px] text-on-surface-variant">
              სტუდენტი ამ კოდით ერთვება შენს ჯგუფს
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {instructorCode ? (
            <>
              <code className="rounded-lg bg-surface-container px-3 py-1.5 text-sm font-bold tracking-[0.15em] text-on-surface">
                {instructorCode}
              </code>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-9 rounded-lg"
                aria-label="კოდის კოპირება"
                onClick={onCopyCode}
              >
                <Copy className="size-4" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 rounded-lg text-xs"
                disabled={isCodePending}
                onClick={onRegenerateCode}
              >
                {isCodePending ? "..." : "ახალი კოდი"}
              </Button>
            </>
          ) : (
            <Button
              type="button"
              size="sm"
              className="h-9 rounded-lg"
              disabled={isCodePending}
              onClick={onCreateCode}
            >
              {isCodePending ? "იქმნება..." : "კოდის შექმნა"}
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}