"use client";

import { useState } from "react";
import { Mail, Pencil, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useGetMe } from "@/features/auth/login/hooks/login";
import type { InstructorDirectoryItem } from "@/features/instructors/api/instructors";
import { InstructorMetaBadgeIcon } from "@/features/instructors/components/instructor-meta-badge-icon";
import { ProfileHeroEditDialog } from "@/features/profile/components/profile-hero-edit-dialog";

type HeroBadge = Readonly<{ icon: string; label: string }>;

type InstructorProfileHeroOwnerProps = {
  instructor: InstructorDirectoryItem;
  categoryLabel: string;
  heroTagline: string;
  heroMetaBadges: readonly HeroBadge[];
  avatarUrl?: string | null;
  hourlyRate?: number | null;
  hideEmail?: boolean;
};

export function InstructorProfileHeroOwner({
  instructor,
  categoryLabel,
  heroTagline,
  heroMetaBadges,
  avatarUrl,
  hourlyRate = null,
  hideEmail = false,
}: InstructorProfileHeroOwnerProps) {
  const { data: me } = useGetMe();
  const [editOpen, setEditOpen] = useState(false);
  const ownerEmail = me?.email ?? instructor.email ?? "";

  return (
    <>
      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h1 className="min-w-0 break-words text-3xl font-extrabold tracking-tight text-on-surface md:text-4xl">
              {instructor.fullName}
            </h1>
            {categoryLabel ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary-container/20 px-3 py-1 text-xs font-semibold text-primary">
                <Sparkles className="size-4" />
                {categoryLabel}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-surface-container-highest px-3 py-1 text-xs text-on-surface-variant">
                კატეგორია ჯერ არ არის მითითებული
              </span>
            )}
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              id="profile-rate"
              onClick={() => setEditOpen(true)}
              className="inline-flex flex-col items-end rounded-xl bg-surface-container px-3 py-2 text-left transition-colors hover:bg-surface-container-high"
            >
              <span className="text-[10px] font-medium tracking-wide text-on-surface-variant uppercase">
                ტარიფი
              </span>
              {hourlyRate != null ? (
                <span className="text-lg font-bold text-primary">
                  ₾{hourlyRate}
                  <span className="text-xs font-normal text-on-surface-variant">
                    {" "}
                    / საათი
                  </span>
                </span>
              ) : (
                <span className="text-xs font-medium text-on-surface-variant">
                  დაამატე
                </span>
              )}
            </button>
            <Button
              type="button"
              variant="secondary"
              className="rounded-xl border border-primary/25 bg-primary/10 text-primary hover:bg-primary/15"
              onClick={() => setEditOpen(true)}
            >
              <Pencil className="size-4" />
              რედაქტირება
            </Button>
          </div>
        </div>

        <p className="max-w-2xl break-words text-base leading-relaxed text-on-surface-variant">
          {heroTagline}
        </p>

        {heroMetaBadges.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            {heroMetaBadges.map((badge) => (
              <span
                key={`${badge.icon}-${badge.label}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-surface-container px-3 py-1.5 text-sm text-on-surface"
              >
                <InstructorMetaBadgeIcon type={badge.icon} />
                {badge.label}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-sm text-on-surface-variant">
            კონტაქტი და გრაფიკი მარჯვენა სვეტშია — სახელი, კატეგორია და ტარიფი
            იცვლება „რედაქტირებიდან“.
          </p>
        )}

        {!hideEmail && ownerEmail ? (
          <p className="flex items-center gap-2 text-sm text-primary">
            <Mail className="size-4 shrink-0" />
            <a href={`mailto:${ownerEmail}`} className="hover:underline">
              {ownerEmail}
            </a>
          </p>
        ) : null}
      </div>

      <ProfileHeroEditDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        email={ownerEmail}
        avatarUrl={avatarUrl}
      />
    </>
  );
}
