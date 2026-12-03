"use client";

import type { KeyboardEvent, MouseEvent } from "react";
import { useState } from "react";
import Image from "next/image";
import {
  ArrowUpRight,
  Award,
  Car,
  Clock,
  ListChecks,
  MapPin,
  Phone,
  ShieldCheck,
  Star,
  Tag,
  UserRound,
  Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { INSTRUCTOR_CATEGORY_OPTIONS } from "@/features/auth/user/schema/user-schema";
import type { InstructorDirectoryItem } from "@/features/instructors/api/instructors";
import { userInitials } from "@/lib/user-display";
import { cn } from "@/lib/utils";

type InstructorDirectoryCardProps = {
  instructor: InstructorDirectoryItem;
  onOpenProfile?: (instructor: InstructorDirectoryItem) => void;
  /** სრული კატალოგი — დამატებითი სახელმწიფო კონტაქტი/მეტა ჩიპები */
  showMemberDetails?: boolean;
};

function truncateMeta(text: string, max = 26) {
  const trimmed = text.trim();
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, max - 1)}…`;
}

function MemberMetaStrip({ instructor }: { instructor: InstructorDirectoryItem }) {
  const vehicleCount = instructor.vehicles?.length ?? 0;
  const certCount = instructor.certificates?.length ?? 0;
  const stepCount = instructor.trainingSteps?.length ?? 0;

  const chips: {
    key: string;
    icon: typeof Phone;
    label: string;
    title?: string;
  }[] = [];

  const phone = instructor.phone?.trim();
  if (phone) {
    chips.push({ key: "phone", icon: Phone, label: phone, title: "ტელეფონი" });
  }

  const hours = instructor.workingHours?.trim();
  if (hours) {
    chips.push({
      key: "hours",
      icon: Clock,
      label: truncateMeta(hours, 28),
      title: hours,
    });
  }

  if (vehicleCount > 0) {
    chips.push({
      key: "vehicles",
      icon: Car,
      label: `${vehicleCount} მანქანა`,
    });
  }

  if (certCount > 0) {
    chips.push({
      key: "certs",
      icon: Award,
      label: `${certCount} სერტიფიკატი`,
    });
  }

  if (stepCount > 0) {
    chips.push({
      key: "steps",
      icon: ListChecks,
      label: `${stepCount} სასწავლო ეტაპი`,
    });
  }

  const packageDeal = instructor.packageDeal?.trim();
  if (packageDeal) {
    chips.push({
      key: "package",
      icon: Tag,
      label: truncateMeta(packageDeal, 24),
      title: packageDeal,
    });
  }

  if (chips.length === 0) return null;

  return (
    <div
      className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap"
      aria-label="დამატებითი ინფორმაცია"
    >
      {chips.map(({ key, icon: Icon, label, title }) => (
        <span
          key={key}
          title={title ?? label}
          className="inline-flex max-w-full min-w-0 items-center gap-1 rounded-lg border border-white/6 bg-surface-container/90 px-2 py-1 text-[10px] font-medium leading-tight text-foreground/90 sm:text-[11px]"
        >
          <Icon className="size-3 shrink-0 text-primary" aria-hidden />
          <span className="truncate">{label}</span>
        </span>
      ))}
    </div>
  );
}

function formatCategoryLabel(value: string) {
  if (value === "ALL") return "ყველა კატეგორია";
  const option = INSTRUCTOR_CATEGORY_OPTIONS.find((row) => row.value === value);
  return option?.label ?? `${value} კატეგორია`;
}

export function InstructorDirectoryCard({
  instructor,
  onOpenProfile,
  showMemberDetails = false,
}: InstructorDirectoryCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const initials = userInitials({
    fullName: instructor.fullName,
    email: instructor.email ?? instructor.fullName,
  });
  const hasPhoto = Boolean(instructor.avatarUrl) && !imageFailed;

  const openProfile = () => {
    onOpenProfile?.(instructor);
  };

  const onCardKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openProfile();
    }
  };

  const onButtonClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    openProfile();
  };

  return (
    <Card
      role="button"
      tabIndex={onOpenProfile ? 0 : undefined}
      onClick={onOpenProfile ? openProfile : undefined}
      onKeyDown={onOpenProfile ? onCardKeyDown : undefined}
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-surface-container-low py-0",
        "shadow-[0_8px_28px_rgb(0_0_0/22%)] ring-1 ring-white/10",
        "transition-all duration-300",
        onOpenProfile &&
          "cursor-pointer hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-[0_16px_40px_rgb(0_0_0/30%)] hover:ring-primary/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-primary/40 to-transparent"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -top-16 -right-10 size-36 rounded-full bg-primary/12 blur-3xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
      />

      <CardHeader className="relative space-y-4 px-5 pt-5 pb-0">
        <div className="flex items-start gap-4">
          <div className="relative shrink-0">
            <div className="rounded-2xl bg-linear-to-br from-primary via-primary-container/85 to-primary/50 p-[2.5px] shadow-lg shadow-primary/15 transition-shadow duration-300 group-hover:shadow-primary/25">
              <div className="relative size-[5.5rem] overflow-hidden rounded-[calc(1rem-2px)] bg-surface-container-highest ring-1 ring-white/10 sm:size-24">
                {hasPhoto ? (
                  <Image
                    src={instructor.avatarUrl!}
                    alt=""
                    fill
                    sizes="96px"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                    onError={() => setImageFailed(true)}
                  />
                ) : (
                  <div className="flex size-full flex-col items-center justify-center bg-linear-to-br from-surface-container via-surface-container-high to-primary/15">
                    {initials ? (
                      <span className="text-2xl font-bold tracking-tight text-primary/80">
                        {initials}
                      </span>
                    ) : (
                      <UserRound className="size-9 text-primary/50" />
                    )}
                  </div>
                )}
                <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/20 via-transparent to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
              </div>
            </div>
            <span
              className="absolute -right-1 -bottom-1 flex size-7 items-center justify-center rounded-lg bg-primary text-on-primary shadow-md ring-2 ring-surface-container-low"
              title="ინსტრუქტორი"
            >
              <ShieldCheck className="size-4 fill-current" />
            </span>
          </div>

          <div className="min-w-0 flex-1 space-y-2 pt-0.5">
            <h3 className="line-clamp-2 text-lg font-bold leading-snug tracking-tight text-foreground transition-colors group-hover:text-primary">
              {instructor.fullName}
            </h3>
            <div className="space-y-1 text-xs text-muted-foreground">
              <p className="flex items-center gap-1.5">
                <MapPin className="size-3.5 shrink-0 text-primary" />
                <span className="truncate">
                  {instructor.city?.trim() || "ქალაქი არ არის მითითებული"}
                </span>
              </p>
              <p className="flex items-center gap-1.5">
                <Users className="size-3.5 shrink-0 text-primary" />
                {instructor.studentCount.toLocaleString("ka-GE")} სტუდენტი
              </p>
              {instructor.rating ? (
                <p
                  className="flex items-center gap-1.5"
                  title={`${instructor.rating.count} შეფასება`}
                >
                  <span className="inline-flex text-amber-400" aria-hidden>
                    {Array.from({ length: 5 }).map((_, index) => (
                      <Star
                        key={index}
                        className={cn(
                          "size-3.5",
                          index < Math.round(instructor.rating!.average)
                            ? "fill-current"
                            : "fill-none text-amber-400/25",
                        )}
                      />
                    ))}
                  </span>
                  <span className="font-semibold tabular-nums text-foreground">
                    {instructor.rating.average.toFixed(1)}
                  </span>
                  <span className="text-muted-foreground">
                    ({instructor.rating.count})
                  </span>
                </p>
              ) : (
                <p className="flex items-center gap-1.5 text-muted-foreground">
                  <Star className="size-3.5 text-amber-400/40" />
                  შეფასება არ არის
                </p>
              )}
            </div>
            {instructor.hourlyRate != null ? (
              <p className="inline-flex items-baseline gap-0.5 rounded-lg bg-surface-container px-2 py-0.5 text-sm font-semibold text-primary">
                ₾{instructor.hourlyRate}
                <span className="text-[10px] font-normal text-muted-foreground">
                  /სთ
                </span>
              </p>
            ) : null}
          </div>
        </div>
      </CardHeader>

      <CardContent className="relative flex flex-1 flex-col gap-3 px-5 pt-4">
        {instructor.instructorCategories.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {instructor.instructorCategories.map((category) => (
              <span
                key={category}
                className="rounded-full border border-primary/15 bg-primary/8 px-2.5 py-0.5 text-[11px] font-semibold text-primary"
              >
                {formatCategoryLabel(category)}
              </span>
            ))}
          </div>
        ) : null}
        {showMemberDetails ? <MemberMetaStrip instructor={instructor} /> : null}
        <p
          className={cn(
            "line-clamp-3 text-sm leading-relaxed text-muted-foreground",
            showMemberDetails ? "min-h-12" : "min-h-16",
          )}
        >
          {instructor.bio?.trim() ||
            "ინსტრუქტორს ჯერ ბიო არ აქვს დამატებული."}
        </p>
      </CardContent>

      <CardFooter className="mt-auto border-t border-white/8 bg-surface-container/40 px-5 py-4">
        <Button
          type="button"
          className="h-11 w-full rounded-xl shadow-md shadow-primary/15"
          onClick={onButtonClick}
        >
          პროფილის ნახვა
          <ArrowUpRight className="size-4 opacity-90" />
        </Button>
      </CardFooter>
    </Card>
  );
}