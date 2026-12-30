"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import type { KeyboardEvent, MouseEvent } from "react";
import {
  ArrowRight,
  Crown,
  Mail,
  MapPin,
  Phone,
  Star,
  UserRound,
} from "lucide-react";

import { LoadingRow } from "@/components/shared/loading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { useGetMe } from "@/features/auth/login/hooks/login";
import type { FeaturedInstructor } from "@/features/home/api/featured-instructors";
import {
  FEATURED_INSTRUCTORS_LIMIT,
  useFeaturedInstructors,
} from "@/features/home/hooks/featured-instructors";
import { cn } from "@/lib/utils";
import { userInitials } from "@/lib/user-display";

function StarRating({ average, compact }: { average: number; compact?: boolean }) {
  const rounded = Math.round(average);
  return (
    <div className="flex items-center justify-center gap-1">
      <div className="flex text-amber-400">
        {Array.from({ length: 5 }).map((_, index) => (
          <Star
            key={index}
            className={cn(
              compact ? "size-3" : "size-3.5",
              index < rounded
                ? "fill-current"
                : "fill-none text-amber-400/25",
            )}
          />
        ))}
      </div>
      <span
        className={cn(
          "font-bold tabular-nums text-foreground",
          compact ? "text-xs" : "text-sm",
        )}
      >
        {average.toFixed(2)}
      </span>
    </div>
  );
}

function instructorProfileHref(instructorId: string, isLoggedIn: boolean) {
  if (isLoggedIn) {
    return `/instructors/${instructorId}`;
  }
  return `/login?next=${encodeURIComponent(`/instructors/${instructorId}`)}`;
}

function FeaturedInstructorCard({
  instructor,
  rank,
  showContact,
  isLoggedIn,
  compact,
}: {
  instructor: FeaturedInstructor;
  rank: number;
  showContact: boolean;
  isLoggedIn: boolean;
  compact?: boolean;
}) {
  const t = useTranslations("home.featuredInstructors");
  const router = useRouter();
  const profileHref = instructorProfileHref(instructor.id, isLoggedIn);

  const openProfile = () => {
    router.push(profileHref);
  };

  const onCardKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (isLoggedIn) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openProfile();
    }
  };

  const stopCardClick = (event: MouseEvent) => {
    event.stopPropagation();
  };
  const initials = userInitials({
    fullName: instructor.fullName,
    email: instructor.email ?? "",
  });
  const isTop = rank === 1;

  return (
    <article
      role={isLoggedIn ? undefined : "button"}
      tabIndex={isLoggedIn ? undefined : 0}
      onClick={isLoggedIn ? undefined : openProfile}
      onKeyDown={isLoggedIn ? undefined : onCardKeyDown}
      className={cn(
        "group relative flex h-full w-full max-w-[24rem] flex-col overflow-hidden rounded-[1.35rem] ring-1 transition-all duration-300 hover:-translate-y-1",
        compact ? "min-h-[328px]" : "min-h-[400px]",
        !isLoggedIn &&
          "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
        isTop
          ? "bg-gradient-to-b from-primary/[0.18] via-white/[0.04] to-transparent ring-primary/35 shadow-[0_20px_50px_rgb(173_198_255_/_16%)]"
          : "border border-white/10 bg-card/80 shadow-[0_16px_40px_rgb(0_0_0_/_12%)] ring-white/10 backdrop-blur-sm",
      )}
    >
      <div className={cn("relative flex flex-1 flex-col", compact ? "p-4 pb-3" : "p-6 pb-4")}>
        <div className="mb-3 flex items-center justify-between gap-2">
          <Badge
            variant="outline"
            className={cn(
              "rounded-full border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-semibold",
              isTop && "border-primary/30 bg-primary/12 text-primary",
            )}
          >
            {isTop ? (
              <>
                <Crown className="size-3" />
                {t("topPick")}
              </>
            ) : (
              `#${rank}`
            )}
          </Badge>
          <span className="text-[10px] text-muted-foreground">
            {t("reviewCount", { count: instructor.rating.count })}
          </span>
        </div>

        <div className="flex flex-1 flex-col items-center text-center">
          <div
            className={cn(
              "relative mb-3 overflow-hidden rounded-2xl bg-surface-container shadow-md ring-2 ring-white/15",
              compact ? "size-[88px]" : "size-[7.5rem]",
              isTop && "ring-primary/30",
            )}
          >
            {instructor.avatarUrl ? (
              <Image
                src={instructor.avatarUrl}
                alt={instructor.fullName}
                fill
                sizes="(max-width:768px) 160px, 120px"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
            ) : (
              <div className="flex size-full items-center justify-center bg-primary/10 text-lg font-bold text-primary">
                {initials || <UserRound className="size-7" />}
              </div>
            )}
          </div>

          <h3
            className={cn(
              "line-clamp-2 font-bold leading-snug text-foreground group-hover:text-primary",
              compact ? "text-base" : "text-lg md:text-xl",
            )}
          >
            {instructor.fullName}
          </h3>

          {instructor.city ? (
            <p className="mt-1 flex items-center justify-center gap-1 text-[11px] text-muted-foreground">
              <MapPin className="size-3 text-primary" />
              <span className="truncate">{instructor.city}</span>
            </p>
          ) : null}

          <div className="mt-2">
            <StarRating average={instructor.rating.average} compact={compact} />
          </div>

          {!compact && instructor.bio ? (
            <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
              {instructor.bio}
            </p>
          ) : null}
        </div>
      </div>

      {showContact && (instructor.phone || instructor.email) ? (
        <div
          className="mx-4 mb-3 space-y-1.5 rounded-xl border border-primary/12 bg-primary/5 p-3"
          onClick={stopCardClick}
        >
          <p className="text-[10px] font-semibold tracking-wide text-primary uppercase">
            {t("contactTitle")}
          </p>
          {instructor.phone ? (
            <a
              href={`tel:${instructor.phone.replace(/\s+/g, "")}`}
              className="flex items-center gap-1.5 text-xs font-medium text-foreground hover:text-primary"
            >
              <Phone className="size-3.5 shrink-0 text-primary" />
              {instructor.phone}
            </a>
          ) : null}
          {instructor.email ? (
            <a
              href={`mailto:${instructor.email}`}
              className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-foreground hover:text-primary"
            >
              <Mail className="size-3.5 shrink-0 text-primary" />
              <span className="truncate">{instructor.email}</span>
            </a>
          ) : null}
        </div>
      ) : null}

      <div
        className={cn(
          "mt-auto border-t border-white/8",
          compact ? "p-3.5" : "p-5",
        )}
      >
        <Button
          render={<Link href={profileHref} />}
          onClick={stopCardClick}
          variant={isTop ? "default" : "outline"}
          size={compact ? "sm" : "default"}
          className={cn(
            "w-full rounded-xl font-semibold",
            compact ? "h-9 text-xs" : "h-11 text-sm",
            isTop && "shadow-md shadow-primary/20",
          )}
        >
          {t("viewProfile")}
          <ArrowRight className="size-3.5" />
        </Button>
      </div>
    </article>
  );
}

/** One near-full-width card on mobile; fixed width from sm up. */
const SLIDE_CLASS =
  "basis-[calc(100%-0.5rem)] max-w-[19.5rem] sm:basis-[min(100%,22rem)] sm:max-w-none md:basis-[min(100%,24rem)]";

function InstructorCarouselRow({
  title,
  instructors,
  rankOffset,
  showContact,
  isLoggedIn,
}: {
  title: string;
  instructors: FeaturedInstructor[];
  rankOffset: number;
  showContact: boolean;
  isLoggedIn: boolean;
}) {
  if (instructors.length === 0) {
    return null;
  }

  const useCenteredGrid = instructors.length <= 3;

  return (
    <div className="space-y-4">
      <h3 className="text-center text-sm font-semibold tracking-wide text-muted-foreground uppercase md:text-left">
        {title}
      </h3>
      {useCenteredGrid ? (
        <div
          className={cn(
            "mx-auto grid w-full max-w-5xl justify-items-center gap-6",
            instructors.length === 1 && "grid-cols-1",
            instructors.length === 2 && "grid-cols-1 sm:grid-cols-2",
            instructors.length === 3 && "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
          )}
        >
          {instructors.map((instructor, index) => (
            <FeaturedInstructorCard
              key={instructor.id}
              instructor={instructor}
              rank={rankOffset + index + 1}
              showContact={showContact}
              isLoggedIn={isLoggedIn}
            />
          ))}
        </div>
      ) : (
        <div className="relative px-1 sm:px-10 md:px-12">
          <Carousel
            opts={{
              align: "start",
              containScroll: "trimSnaps",
              dragFree: false,
            }}
            className="w-full"
          >
            <CarouselContent className="-ml-3 sm:-ml-4">
              {instructors.map((instructor, index) => (
                <CarouselItem
                  key={instructor.id}
                  className={cn(
                    "flex justify-center pl-3 sm:pl-4",
                    SLIDE_CLASS,
                  )}
                >
                  <FeaturedInstructorCard
                    instructor={instructor}
                    rank={rankOffset + index + 1}
                    showContact={showContact}
                    isLoggedIn={isLoggedIn}
                    compact
                  />
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious
              variant="outline"
              className="left-0 hidden size-9 border-white/15 bg-card/95 shadow-md hover:bg-card disabled:opacity-30 sm:inline-flex"
            />
            <CarouselNext
              variant="outline"
              className="right-0 hidden size-9 border-white/15 bg-card/95 shadow-md hover:bg-card disabled:opacity-30 sm:inline-flex"
            />
          </Carousel>
        </div>
      )}
    </div>
  );
}

export function FeaturedInstructorsSection() {
  const t = useTranslations("home.featuredInstructors");
  const { data: me, isLoading: isMeLoading } = useGetMe();
  const { data, isLoading, isError } = useFeaturedInstructors(
    FEATURED_INSTRUCTORS_LIMIT,
  );

  const isLoggedIn = Boolean(me);
  const showContact = isLoggedIn;
  const elite = data?.slice(0, 5) ?? [];
  const rising = data?.slice(5, FEATURED_INSTRUCTORS_LIMIT) ?? [];

  const showEmpty = !isLoading && (isError || !data?.length);

  return (
    <section
      id="featured-instructors"
      className="relative bg-gradient-to-b from-primary/[0.04] via-background to-background px-5 py-14 sm:px-6 md:py-20"
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -right-32 top-0 size-80 rounded-full bg-primary/8 blur-[100px]" />
        <div className="absolute -left-24 bottom-0 size-64 rounded-full bg-primary/6 blur-[80px]" />
      </div>

      <div className="relative z-10 mx-auto max-w-container">
        <div className="mb-8 flex flex-col items-center gap-3 text-center md:mb-10">
          <Badge
            variant="outline"
            className="rounded-full border-primary/25 bg-primary/10 px-4 py-1 text-xs font-semibold tracking-wide text-primary uppercase"
          >
            <Star className="size-3.5 fill-amber-400 text-amber-400" />
            {t("badge")}
          </Badge>
          <h2 className="max-w-2xl text-2xl font-extrabold tracking-tight md:text-3xl lg:text-4xl">
            {t("title")}
          </h2>
          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground md:text-base">
            {t("lead")}
          </p>
          {!isMeLoading && !me ? (
            <p className="text-xs text-muted-foreground md:text-sm">
              {t("loginHint")}{" "}
              <Link
                href="/login"
                className="font-semibold text-primary hover:underline"
              >
                {t("loginLink")}
              </Link>
            </p>
          ) : null}
        </div>

        {isLoading ? (
          <LoadingRow
            className="py-20 text-sm"
            size={20}
            message={t("loading")}
          />
        ) : showEmpty ? (
          <div className="mx-auto max-w-lg rounded-2xl border border-dashed border-white/15 bg-card/50 px-6 py-10 text-center">
            <p className="text-sm text-muted-foreground">{t("empty")}</p>
            <Button
              render={<Link href="/instructors" />}
              className="mt-5 h-10 rounded-xl"
            >
              {t("browseAll")}
              <ArrowRight className="size-4" />
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-8 md:gap-10">
            <InstructorCarouselRow
              title={t("tierElite")}
              instructors={elite}
              rankOffset={0}
              showContact={showContact}
              isLoggedIn={isLoggedIn}
            />
            {rising.length > 0 ? (
              <InstructorCarouselRow
                title={t("tierRising")}
                instructors={rising}
                rankOffset={5}
                showContact={showContact}
                isLoggedIn={isLoggedIn}
              />
            ) : null}
          </div>
        )}

        {!showEmpty && !isLoading ? (
          <div className="mt-10 flex justify-center">
            <Button
              render={<Link href="/instructors" />}
              variant="outline"
              className="h-11 rounded-xl border-white/15 bg-white/5 px-8"
            >
              {t("browseAll")}
              <ArrowRight className="size-4" />
            </Button>
          </div>
        ) : null}
      </div>
    </section>
  );
}