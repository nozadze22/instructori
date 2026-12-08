"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo } from "react";
import {
  ArrowRight,
  Lock,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Star,
  UserRound,
  Users,
} from "lucide-react";

import { LoadingRow } from "@/components/shared/loading";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { useGetMe } from "@/features/auth/login/hooks/login";
import type { InstructorDirectoryItem } from "@/features/instructors/api/instructors";
import { InstructorProfileMessageForm } from "@/features/instructors/components/instructor-profile-message-form";
import { InstructorProfileReviewForm } from "@/features/instructors/components/instructor-profile-review-form";
import {
  useInstructorConversationStatus,
  usePublicInstructor,
} from "@/features/instructors/hooks/instructors";
import {
  useMyInstructorReview,
  usePublicInstructorReviews,
} from "@/features/instructors/hooks/instructor-reviews";
import { INSTRUCTOR_CATEGORY_OPTIONS } from "@/features/auth/user/schema/user-schema";
import { cn } from "@/lib/utils";
import { userInitials } from "@/lib/user-display";

function formatCategories(categories: string[]) {
  if (categories.includes("ALL")) return "ყველა კატეგორია";
  if (categories.length === 0) return null;
  return categories
    .map(
      (value) =>
        INSTRUCTOR_CATEGORY_OPTIONS.find((option) => option.value === value)
          ?.label ?? value,
    )
    .join(" · ");
}

function ModalSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-2.5">
      <h3 className="text-[11px] font-bold tracking-[0.14em] text-primary uppercase">
        {title}
      </h3>
      {children}
    </section>
  );
}

function LockedOverlay({ loginNext }: { loginNext: string }) {
  return (
    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-white/85 px-6 text-center backdrop-blur-md dark:bg-background/85">
      <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Lock className="size-5" />
      </div>
      <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
        სრული ინფორმაცია, კონტაქტი და შეფასება ხილულია მხოლოდ ავტორიზებულ
        მომხმარებლებისთვის.
      </p>
      <Button
        render={<Link href={loginNext} />}
        className="h-11 rounded-full px-8 font-semibold"
      >
        შესვლა
      </Button>
      <Link
        href={`/register?next=${encodeURIComponent("/instructors")}`}
        className="text-xs font-medium text-primary hover:underline"
      >
        რეგისტრაცია
      </Link>
    </div>
  );
}

type InstructorModalProps = {
  instructorId: string | null;
  preview?: InstructorDirectoryItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function InstructorModal({
  instructorId,
  preview,
  open,
  onOpenChange,
}: InstructorModalProps) {
  const loginNext = `/login?next=${encodeURIComponent("/instructors")}`;
  const { data: me, isFetched: meFetched } = useGetMe();
  const canSeeFull = Boolean(me);

  const { data: profile, isLoading: isProfileLoading } = usePublicInstructor(
    instructorId,
    open,
  );

  const display = profile ?? preview;
  const id = instructorId ?? preview?.id ?? "";

  const { data: reviewPages, isLoading: reviewsLoading } =
    usePublicInstructorReviews(id, { enabled: open && Boolean(id) });

  const isStudent = me?.role === "USER";
  const { data: myReview, isLoading: isMineLoading } = useMyInstructorReview(
    id,
    Boolean(open && id && isStudent && canSeeFull),
  );
  const { data: conversationStatus } = useInstructorConversationStatus(id, {
    enabled: open && Boolean(id) && isStudent && canSeeFull,
  });
  const chatApproved = conversationStatus?.status === "ACCEPTED";
  const chatPending = conversationStatus?.status === "PENDING";

  const summary = reviewPages?.pages[0]?.summary;
  const reviewItems = useMemo(
    () => reviewPages?.pages.flatMap((page) => page.items).slice(0, 4) ?? [],
    [reviewPages?.pages],
  );

  const initials = userInitials({
    fullName: display?.fullName ?? "",
    email: display?.email ?? "",
  });

  const categories = display
    ? formatCategories(display.instructorCategories)
    : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton
        overlayClassName="z-[200] bg-black/20 supports-backdrop-filter:backdrop-blur-sm"
        className={cn(
          "z-[201] grid max-h-[min(92vh,880px)] w-[calc(100%-1.5rem)] max-w-5xl gap-0 overflow-hidden overflow-x-hidden rounded-3xl border border-slate-200/80 p-0 shadow-2xl shadow-primary/10 sm:max-w-5xl sm:w-full",
          "bg-gradient-to-br from-white via-white to-primary/[0.06]",
          "dark:border-white/10 dark:from-surface-low dark:via-surface-low dark:to-primary/[0.08]",
        )}
      >
        <DialogTitle className="sr-only">
          {display?.fullName ?? "ინსტრუქტორი"}
        </DialogTitle>

        {!display && isProfileLoading ? (
          <LoadingRow
            className="py-24 text-sm"
            size={20}
            message="იტვირთება..."
          />
        ) : !display ? null : (
          <div className="grid max-h-[min(92vh,880px)] min-h-0 overflow-hidden md:grid-cols-[minmax(0,42%)_minmax(0,1fr)]">
            {/* სრული სიმაღლის პორტრეტი */}
            <div className="relative min-h-[min(40vh,320px)] w-full md:min-h-0 md:h-auto">
              <div className="absolute inset-0 overflow-hidden bg-gradient-to-br from-primary/15 via-surface-container to-primary/5">
                {display.avatarUrl ? (
                  <Image
                    src={display.avatarUrl}
                    alt={display.fullName}
                    fill
                    sizes="(max-width: 768px) 100vw, 42vw"
                    className="object-cover"
                    priority
                  />
                ) : (
                  <div className="flex size-full items-center justify-center bg-gradient-to-br from-surface-container via-surface-container-high to-primary/10">
                    <span className="text-5xl font-bold text-primary/70">
                      {initials || <UserRound className="size-20 opacity-50" />}
                    </span>
                  </div>
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent md:from-black/20" />
                <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/20" />
              </div>
              <div className="pointer-events-none absolute inset-x-0 bottom-0 p-5 md:hidden">
                <p className="text-xl font-bold tracking-tight text-white drop-shadow-md">
                  {display.fullName}
                </p>
              </div>
            </div>

            {/* ინფორმაცია — ღია, პროფილის ხაზით */}
            <div className="relative flex min-h-0 min-w-0 max-h-[min(58vh,640px)] flex-col overflow-hidden md:max-h-[min(92vh,880px)]">
              <div className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-primary/8 blur-3xl" />

              <header className="relative shrink-0 border-b border-slate-200/80 px-4 pt-5 pb-3 sm:px-6 sm:pt-6 sm:pb-4 dark:border-white/10">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-2">
                    <h2 className="text-2xl font-extrabold leading-tight tracking-tight text-foreground max-md:sr-only md:text-3xl">
                      {display.fullName}
                    </h2>
                    {canSeeFull ? (
                      <div className="flex flex-wrap items-center gap-2.5 text-xs text-muted-foreground">
                        {display.city ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-slate-200/80 bg-white/90 px-2.5 py-1 shadow-sm dark:border-white/10 dark:bg-surface-container/90">
                            <MapPin className="size-3.5 text-primary" />
                            {display.city}
                          </span>
                        ) : null}
                        <span className="inline-flex items-center gap-1 rounded-full border border-slate-200/80 bg-white/90 px-2.5 py-1 shadow-sm dark:border-white/10 dark:bg-surface-container/90">
                          <Users className="size-3.5 text-primary" />
                          {display.studentCount} სტუდენტი
                        </span>
                        {categories ? (
                          <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">
                            {categories}
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                  {canSeeFull && display.hourlyRate != null ? (
                    <div className="shrink-0 sm:text-right">
                      <span className="text-2xl font-extrabold text-primary">
                        ₾{display.hourlyRate}
                      </span>
                      <span className="block text-[10px] text-muted-foreground">
                        ფიქსირებული
                      </span>
                    </div>
                  ) : null}
                </div>
                {canSeeFull ? (
                  summary && summary.average != null ? (
                    <div className="mt-3 flex items-center gap-2 text-sm">
                      <div className="flex text-amber-400">
                        {Array.from({ length: 5 }).map((_, index) => (
                          <Star
                            key={index}
                            className={cn(
                              "size-3.5",
                              index < Math.round(summary.average!)
                                ? "fill-current"
                                : "fill-none text-amber-400/30",
                            )}
                          />
                        ))}
                      </div>
                      <span className="font-semibold text-foreground">
                        {summary.average.toFixed(2)}
                      </span>
                      <span className="text-muted-foreground">
                        ({summary.count} შეფასება)
                      </span>
                    </div>
                  ) : (
                    <p className="mt-3 text-xs text-muted-foreground">
                      ჯერ შეფასება არ არის
                    </p>
                  )
                ) : null}
              </header>

              <div className="popover-scrollbar relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-4 py-4 pt-5 sm:px-6 sm:py-5 sm:pt-6">
                <div
                  className={cn(
                    "min-w-0 space-y-6 break-words transition-[filter,opacity]",
                    !canSeeFull && meFetched && "blur-md opacity-60",
                  )}
                >
                  <ModalSection title="აღწერა">
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {display.bio?.trim() ||
                        "ინსტრუქტორს ჯერ ბიო არ აქვს დამატებული."}
                    </p>
                  </ModalSection>

                  <ModalSection title="გამოცდილობა">
                    {profile?.trainingSteps && profile.trainingSteps.length > 0 ? (
                      <ul className="space-y-3">
                        {profile.trainingSteps.map((step) => (
                          <li
                            key={step.id}
                            className="rounded-2xl border border-slate-200/90 bg-white/90 p-3 shadow-sm dark:border-white/10 dark:bg-surface-container/90"
                          >
                            <p className="text-sm font-semibold text-foreground">
                              {step.title}
                            </p>
                            {step.description ? (
                              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                {step.description}
                              </p>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        გამოცდილების ნაბიჯები ჯერ არ არის დამატებული.
                      </p>
                    )}
                  </ModalSection>

                  {canSeeFull && (display.phone || display.email) ? (
                    <ModalSection title="საკონტაქტო">
                      <div className="flex flex-col gap-2.5">
                        {display.phone ? (
                          <a
                            href={`tel:${display.phone.replace(/\s/g, "")}`}
                            className="flex w-full min-w-0 items-start gap-3 rounded-xl border border-slate-200/90 bg-white/95 p-3 text-sm text-foreground shadow-sm transition-colors hover:border-primary/30 hover:bg-white dark:border-white/12 dark:bg-surface-container/90"
                          >
                            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                              <Phone className="size-4" />
                            </span>
                            <span className="min-w-0 flex-1 break-all pt-1.5 font-medium leading-snug">
                              {display.phone}
                            </span>
                          </a>
                        ) : null}
                        {display.email ? (
                          <a
                            href={`mailto:${display.email}`}
                            className="flex w-full min-w-0 items-start gap-3 rounded-xl border border-slate-200/90 bg-white/95 p-3 text-sm text-primary shadow-sm transition-colors hover:border-primary/30 hover:bg-white dark:border-white/12 dark:bg-surface-container/90"
                          >
                            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                              <Mail className="size-4" />
                            </span>
                            <span className="min-w-0 flex-1 break-all pt-1.5 font-medium leading-snug hover:underline">
                              {display.email}
                            </span>
                          </a>
                        ) : null}
                      </div>
                    </ModalSection>
                  ) : null}

                  {canSeeFull && isStudent ? (
                    <div id="instructor-modal-message" className="scroll-mt-4">
                    <ModalSection title="შეტყობინება">
                      {chatApproved ? (
                        <div className="rounded-2xl border border-slate-200/90 bg-white/95 p-4 shadow-sm dark:border-white/10 dark:bg-surface-container/95">
                          <p className="mb-3 text-xs text-muted-foreground">
                            მოთხოვნა დამტკიცებულია — გაგზავნე შეტყობინება პირდაპირ
                            ჩატში.
                          </p>
                          <Button
                            render={
                              <Link
                                href={`/messages?with=${encodeURIComponent(id)}`}
                              />
                            }
                            nativeButton={false}
                            className="h-10 w-full rounded-xl"
                          >
                            <MessageSquare className="size-4" />
                            ჩატში წერა
                          </Button>
                        </div>
                      ) : chatPending ? (
                        <p className="rounded-2xl border border-dashed border-slate-200/90 bg-slate-50/80 px-4 py-4 text-xs text-muted-foreground dark:border-white/15">
                          მოთხოვნა უკვე გაგზავნილია — დაელოდე ინსტრუქტორის
                          პასუხს.
                        </p>
                      ) : (
                        <div className="overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/[0.05] via-white to-sky-500/[0.04] p-4 shadow-sm dark:from-primary/10 dark:via-surface-container">
                          <p className="mb-3 text-xs leading-relaxed text-muted-foreground">
                            გაგზავნე პირველი შეტყობინება — ინსტრუქტორი დათანხმების
                            შემდეგ გაიხსნება ჩატი.
                          </p>
                          <InstructorProfileMessageForm
                            instructorId={id}
                            compact
                          />
                        </div>
                      )}
                    </ModalSection>
                    </div>
                  ) : null}

                  <ModalSection title="მიმოხილვები">
                    {reviewsLoading ? (
                      <LoadingRow
                        className="justify-start text-xs text-muted-foreground"
                        size={16}
                        message="იტვირთება..."
                      />
                    ) : reviewItems.length === 0 ? (
                      <p className="rounded-2xl border border-dashed border-slate-200/90 px-4 py-6 text-center text-xs text-muted-foreground dark:border-white/15">
                        ჯერ მიმოხილვები არ არის
                      </p>
                    ) : (
                      <ul className="space-y-3">
                        {reviewItems.map((review) => (
                          <li
                            key={review.id}
                            className="rounded-2xl border border-slate-200/90 bg-white/90 p-3 shadow-sm dark:border-white/10 dark:bg-surface-container/90"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-foreground">
                                {review.student.fullName}
                              </span>
                              <div className="flex text-amber-400">
                                {Array.from({ length: review.rating }).map(
                                  (_, index) => (
                                    <Star
                                      key={index}
                                      className="size-3 fill-current"
                                    />
                                  ),
                                )}
                              </div>
                            </div>
                            {review.comment ? (
                              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                                {review.comment}
                              </p>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    )}
                  </ModalSection>

                  {canSeeFull ? (
                    <div className="rounded-2xl border border-slate-200/90 bg-white/95 p-1 shadow-sm dark:border-white/10 dark:bg-surface-container/95">
                      {isMineLoading ? (
                        <LoadingRow
                          className="justify-start px-4 py-3 text-xs text-muted-foreground"
                          size={16}
                          message="იტვირთება..."
                        />
                      ) : (
                        <InstructorProfileReviewForm
                          instructorId={id}
                          existingReview={myReview ?? null}
                          isLoggedIn={canSeeFull}
                          isStudent={isStudent}
                        />
                      )}
                    </div>
                  ) : null}
                </div>

                {!canSeeFull && meFetched ? (
                  <LockedOverlay loginNext={loginNext} />
                ) : null}
              </div>

              {canSeeFull ? (
                <footer className="shrink-0 border-t border-slate-200/80 bg-gradient-to-t from-slate-50/90 via-white to-white px-4 py-4 pt-5 sm:px-6 dark:border-white/10 dark:from-surface-low dark:via-surface-low dark:to-surface-low">
                  <div className="flex min-w-0 flex-col gap-2.5">
                    {isStudent ? (
                      <Button
                        render={
                          chatApproved ? (
                            <Link
                              href={`/messages?with=${encodeURIComponent(id)}`}
                            />
                          ) : (
                            <a href="#instructor-modal-message" />
                          )
                        }
                        nativeButton={false}
                        variant={chatApproved ? "default" : "outline"}
                        className={cn(
                          "h-12 w-full justify-center gap-2 rounded-xl text-sm font-semibold shadow-sm",
                          chatApproved
                            ? "shadow-md shadow-primary/20"
                            : "border-slate-200/90 bg-white text-primary hover:border-primary/35 hover:bg-primary/5 dark:border-white/15 dark:bg-surface-container",
                        )}
                      >
                        <MessageSquare className="size-4" />
                        {chatApproved ? "ჩატში წერა" : "მესიჯის გაგზავნა"}
                      </Button>
                    ) : null}
                    <Button
                      variant="default"
                      render={
                        <Link
                          href={`/instructors/${id}`}
                          className="text-white no-underline hover:text-white"
                        />
                      }
                      nativeButton={false}
                      className="h-12 w-full justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-white shadow-md shadow-primary/25 transition-transform hover:bg-primary/90 hover:text-white hover:scale-[1.01] active:scale-[0.99] [&_svg]:text-white"
                    >
                      სრული პროფილი
                      <ArrowRight className="size-4" />
                    </Button>
                  </div>
                </footer>
              ) : null}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}