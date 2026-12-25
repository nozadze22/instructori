"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { MapPin, Star, UserRound } from "lucide-react";

import { userInitials } from "@/lib/user-display";
import { cn } from "@/lib/utils";
import type { AssistantInstructorCard } from "@/features/ai-assistant/lib/instructor-tool-results";

export function AssistantInstructorCards({
  instructors,
}: {
  instructors: AssistantInstructorCard[];
}) {
  if (instructors.length === 0) {
    return null;
  }

  return (
    <div className="mt-2 flex w-full min-w-0 max-w-full flex-col gap-2 sm:pl-9">
      {instructors.map((instructor) => (
        <AssistantInstructorCardView
          key={instructor.id}
          instructor={instructor}
        />
      ))}
    </div>
  );
}

function AssistantInstructorCardView({
  instructor,
}: {
  instructor: AssistantInstructorCard;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const hasPhoto = Boolean(instructor.avatarUrl) && !imageFailed;
  const initials = userInitials({ fullName: instructor.fullName });
  const rating = instructor.rating?.average;

  return (
    <Link
      href={`/instructors/${instructor.id}`}
      className={cn(
        "flex w-full min-w-0 max-w-full items-center gap-3 overflow-hidden",
        "rounded-2xl border border-border/70 bg-surface-low px-3 py-2.5",
        "ring-1 ring-border/50 transition-colors hover:border-primary/30 hover:bg-surface-high/60",
      )}
    >
      <div className="relative size-14 shrink-0 overflow-hidden rounded-2xl bg-surface-high ring-1 ring-border/60">
        {hasPhoto ? (
          <Image
            src={instructor.avatarUrl!}
            alt=""
            width={56}
            height={56}
            className="size-14 object-cover"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="flex size-full items-center justify-center bg-primary/10 text-sm font-semibold text-primary">
            {initials || <UserRound className="size-5" />}
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1 overflow-hidden">
        <p className="truncate text-sm font-semibold text-foreground">
          {instructor.fullName}
        </p>
        <p className="text-muted-foreground mt-0.5 flex min-w-0 items-center gap-1 text-xs">
          <MapPin className="size-3 shrink-0 text-primary" />
          <span className="truncate">
            {instructor.city?.trim() || "ქალაქი არ არის მითითებული"}
          </span>
        </p>
        <div className="mt-1 flex min-w-0 flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
          {instructor.instructorCategories.length > 0 ? (
            <span>{instructor.instructorCategories.join(" · ")}</span>
          ) : null}
          {typeof rating === "number" ? (
            <span className="inline-flex items-center gap-0.5 text-amber-500">
              <Star className="size-3 fill-current" />
              {rating.toFixed(1)}
            </span>
          ) : null}
          {instructor.hourlyRate ? (
            <span>{instructor.hourlyRate} ₾/სთ</span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
