"use client";

import Link from "next/link";
import {
  BadgeCheck,
  CalendarDays,
  Camera,
  KeyRound,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Settings,
} from "lucide-react";

import { ImageUpload } from "@/components/shared/image-upload";
import { Loading } from "@/components/shared/loading";
import type { ImageUploadChangePayload } from "@/components/shared/image-upload";
import { cn } from "@/lib/utils";
import { UserProfileMetaBadge } from "@/features/profile/components/user-profile/user-profile-meta-badge";

export function UserProfileHeroSection({
  fullName,
  email,
  heroTagline,
  initials,
  avatarUrl,
  phoneDisplay,
  cityDisplay,
  createdAtLabel,
  isUploadingAvatar,
  isRemovingAvatar,
  onAvatarChange,
  onAvatarClear,
}: {
  fullName: string;
  email: string;
  heroTagline: string;
  initials: string;
  avatarUrl: string | null;
  phoneDisplay: string | null;
  cityDisplay: string | null;
  createdAtLabel: string | null;
  isUploadingAvatar: boolean;
  isRemovingAvatar: boolean;
  onAvatarChange: (payload: ImageUploadChangePayload) => void;
  onAvatarClear: () => void;
}) {
  return (
    <section
      id="profile-user-hero"
      className="relative overflow-hidden rounded-2xl bg-surface-container-low p-6 shadow-xl sm:p-8"
    >
      <div className="pointer-events-none absolute -top-24 -right-24 size-96 rounded-full bg-primary/10 blur-3xl" />
      <div className="pointer-events-none absolute right-1/3 -bottom-20 size-80 rounded-full bg-primary-container/10 blur-3xl" />

      <div className="relative z-10 flex min-w-0 flex-col gap-8 md:flex-row md:items-start">
        <div
          id="profile-user-avatar"
          className="relative mx-auto shrink-0 scroll-mt-24 md:mx-0"
        >
          <div className="relative size-36 rounded-2xl bg-linear-to-br from-primary via-primary-container/80 to-primary/40 p-[3px] shadow-xl shadow-primary/20 sm:size-40">
            <div className="relative size-full overflow-hidden rounded-[calc(1rem-2px)] bg-surface-container-highest ring-1 ring-white/10">
              <ImageUpload
                variant="avatar"
                avatarLayout="profile"
                placeholderInitials={initials}
                value={avatarUrl}
                className="size-full gap-0"
                previewClassName="size-full max-w-none min-h-full rounded-[calc(1rem-2px)] border-0 aspect-auto"
                disabled={isUploadingAvatar || isRemovingAvatar}
                onChange={onAvatarChange}
                onClear={onAvatarClear}
              />
              {isUploadingAvatar || isRemovingAvatar ? (
                <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-surface-container-lowest/60 backdrop-blur-sm">
                  <Loading size={32} />
                </div>
              ) : null}
            </div>
            {!avatarUrl ? (
              <span
                aria-hidden
                className="pointer-events-none absolute -right-1 -bottom-1 z-10 flex size-10 items-center justify-center rounded-full bg-primary text-on-primary shadow-lg ring-4 ring-surface-container-low"
              >
                <Camera className="size-4" />
              </span>
            ) : null}
          </div>
        </div>

        <div className="min-w-0 flex-1 space-y-4 text-center md:text-left">
          <div className="flex flex-col items-center gap-3 md:items-start">
            <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
              <h1 className="min-w-0 break-words text-3xl font-extrabold tracking-tight text-on-surface md:text-4xl">
                {fullName}
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-primary-container/20 px-3 py-1 text-xs font-semibold text-primary">
                <BadgeCheck className="size-4" />
                მომხმარებელი
              </span>
            </div>
            <p className="max-w-2xl text-base leading-relaxed text-on-surface-variant">
              {heroTagline}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
            <UserProfileMetaBadge
              icon={Mail}
              label={email}
              href={`mailto:${email}`}
            />
            {phoneDisplay ? (
              <UserProfileMetaBadge
                icon={Phone}
                label={phoneDisplay}
                href={`tel:${phoneDisplay.replace(/\s/g, "")}`}
              />
            ) : (
              <Link
                href="#profile-phone"
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-surface-container px-3 py-1.5 text-sm text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-primary"
              >
                <Phone className="size-4 shrink-0 text-primary" aria-hidden />
                დაამატე ტელეფონი
              </Link>
            )}
            {cityDisplay ? (
              <UserProfileMetaBadge icon={MapPin} label={cityDisplay} />
            ) : (
              <Link
                href="#profile-city"
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-surface-container px-3 py-1.5 text-sm text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-primary"
              >
                <MapPin className="size-4 shrink-0 text-primary" aria-hidden />
                დაამატე ქალაქი
              </Link>
            )}
            {createdAtLabel ? (
              <UserProfileMetaBadge
                icon={CalendarDays}
                label={`რეგისტრაცია · ${createdAtLabel}`}
              />
            ) : null}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-1 md:justify-start">
            <Link
              href="#profile-personal-info"
              className={cn(
                "inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold",
                "border border-primary/35 bg-primary/10 text-primary",
                "transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground",
              )}
            >
              <Pencil className="size-4 shrink-0" aria-hidden />
              პროფილის შევსება
            </Link>
            <Link
              href="#profile-instructor-group"
              className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/10 bg-surface-container px-4 text-sm font-semibold text-on-surface transition-colors hover:border-primary/30 hover:text-primary"
            >
              <KeyRound className="size-4 shrink-0" aria-hidden />
              ინსტრუქტორის კოდი
            </Link>
            <Link
              href="/profile/settings"
              className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/10 bg-surface-container px-4 text-sm font-semibold text-on-surface transition-colors hover:border-primary/30 hover:text-primary"
            >
              <Settings className="size-4 shrink-0" aria-hidden />
              ანგარიშის მართვა
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}