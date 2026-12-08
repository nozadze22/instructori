"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Banknote,
  Clock,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { useGetMe } from "@/features/auth/login/hooks/login";
import type { InstructorDirectoryItem } from "@/features/instructors/api/instructors";
import { InstructorEditableContactRow } from "@/features/instructors/components/instructor-editable-contact-row";
import { InstructorProfileMessageForm } from "@/features/instructors/components/instructor-profile-message-form";
import { PhoneEditDialog } from "@/features/profile/components/phone-edit-dialog";
import { WorkingHoursEditDialog } from "@/features/profile/components/working-hours-edit-dialog";
import { useInstructorConversationStatus } from "@/features/instructors/hooks/instructors";
import { useGetProfile } from "@/features/profile/hooks/profile";
import { displayWorkingHours } from "@/features/profile/lib/working-hours";

type InstructorProfileContactCenterProps = {
  instructor: InstructorDirectoryItem;
  isOwner: boolean;
  variant?: "sidebar" | "inline";
};

export function InstructorProfileContactCenter({
  instructor,
  isOwner,
  variant = "sidebar",
}: InstructorProfileContactCenterProps) {
  const { data: me } = useGetMe();
  const { data: profile } = useGetProfile({ enabled: isOwner });
  const isStudentViewer = !isOwner && me?.role === "USER";
  const { data: conversationStatus } = useInstructorConversationStatus(
    instructor.id,
    { enabled: isStudentViewer },
  );
  const [workingHoursOpen, setWorkingHoursOpen] = useState(false);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const chatApproved =
    isStudentViewer && conversationStatus?.status === "ACCEPTED";
  const requestPending =
    isStudentViewer && conversationStatus?.status === "PENDING";

  const workingHours =
    (isOwner ? profile?.workingHours : null) ??
    instructor.workingHours ??
    null;

  const phone =
    (isOwner ? profile?.phone : null) ??
    instructor.phone ??
    null;

  const ownerEmail = isOwner ? (me?.email ?? null) : null;

  const isInline = variant === "inline";
  const sectionTitle =
    isInline && isStudentViewer
      ? "დაუკავშირდით ინსტრუქტორს"
      : "საკონტაქტო ცენტრი";
  const sectionSubtitle =
    isInline && isStudentViewer
      ? "გაგზავნე მოთხოვნა საუბარზე — ინსტრუქტორი დათანხმების შემდეგ გაიხსნება ჩატი."
      : null;

  const messageBlock = isOwner ? null : chatApproved ? (
    <div className="space-y-3">
      <Button
        render={
          <Link href={`/messages?with=${encodeURIComponent(instructor.id)}`} />
        }
        nativeButton={false}
        className="h-10 w-full rounded-xl"
      >
        <MessageSquare className="size-4" />
        ჩატის გახსნა
      </Button>
      <p className="text-xs text-on-surface-variant">
        მოთხოვნა დამტკიცებულია — შეგიძლია პირდაპირ ჩატში მიწერო.
      </p>
    </div>
  ) : requestPending ? (
    <div className="rounded-xl border border-border/80 bg-background p-4 text-sm text-on-surface-variant">
      მოთხოვნა უკვე გაგზავნილია — დაელოდე ინსტრუქტორის პასუხს (დათანხმება ან უარყოფა).
    </div>
  ) : (
    <div className="overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/[0.06] via-white to-sky-500/[0.05] p-5 shadow-sm dark:from-primary/10 dark:via-surface-container dark:to-surface-low">
      <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-on-surface">
        <span className="flex size-8 items-center justify-center rounded-lg bg-primary/12 text-primary">
          <MessageSquare className="size-4 shrink-0" />
        </span>
        მოთხოვნა საუბარზე
      </p>
      <p className="mb-4 text-xs leading-relaxed text-on-surface-variant">
        დაწერე პირველ შეტყობინებას — ინსტრუქტორი დაამტკიცებს ან უარყოფს, შემდეგ გაიხსნება ჩატი.
      </p>
      <InstructorProfileMessageForm
        instructorId={instructor.id}
        compact={isInline}
      />
    </div>
  );

  return (
    <>
      <div
        id="profile-contact"
        className={
          isInline
            ? "scroll-mt-24 overflow-hidden rounded-3xl border border-slate-200/80 bg-gradient-to-br from-white via-slate-50/80 to-primary/[0.05] p-6 shadow-lg shadow-slate-900/[0.04] sm:p-8 dark:border-white/10 dark:from-surface-low dark:via-surface-low dark:to-primary/[0.08]"
            : "scroll-mt-24 rounded-2xl bg-surface-container-low p-5 shadow-sm"
        }
      >
        <div className="mb-5">
          {isInline && isStudentViewer ? (
            <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">
              სტუდენტისთვის
            </p>
          ) : null}
          <h3 className="mt-1 text-xl font-semibold text-on-surface">{sectionTitle}</h3>
          {sectionSubtitle ? (
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-on-surface-variant">
              {sectionSubtitle}
            </p>
          ) : null}
        </div>

        {isInline && messageBlock ? (
          <div className="mb-6">{messageBlock}</div>
        ) : null}

        <div
          className={
            isInline
              ? "grid grid-cols-1 gap-3 sm:grid-cols-2"
              : "flex flex-col gap-3"
          }
        >
          <InstructorEditableContactRow
            className={
              isInline
                ? "border border-slate-200/70 bg-white/90 shadow-sm hover:border-primary/25 hover:bg-white dark:border-white/10 dark:bg-surface-container/90"
                : undefined
            }
            icon={
              <span className="flex size-full items-center justify-center rounded-lg bg-emerald-500/10">
                <Phone className="size-5 text-emerald-400" />
              </span>
            }
            label="ტელეფონი / WhatsApp"
            value={phone ?? (isOwner ? "დაამატე ნომერი" : "—")}
            href={
              !isOwner && phone
                ? `tel:${phone.replace(/\s/g, "")}`
                : undefined
            }
            isOwner={isOwner}
            onEdit={isOwner ? () => setPhoneOpen(true) : undefined}
          />

          <InstructorEditableContactRow
            className={
              isInline
                ? "border border-slate-200/70 bg-white/90 shadow-sm hover:border-primary/25 hover:bg-white dark:border-white/10 dark:bg-surface-container/90"
                : undefined
            }
            icon={
              <span className="flex size-full items-center justify-center rounded-lg bg-primary/10">
                <Clock className="size-5 text-primary" />
              </span>
            }
            label="სამუშაო გრაფიკი"
            value={displayWorkingHours(
              workingHours,
              isOwner ? "დაამატე გრაფიკი" : "მითითებული არ არის",
            )}
            isOwner={isOwner}
            onEdit={isOwner ? () => setWorkingHoursOpen(true) : undefined}
          />

          {ownerEmail ? (
            <InstructorEditableContactRow
              icon={
                <span className="flex size-full items-center justify-center rounded-lg bg-primary/10">
                  <Mail className="size-5 text-primary" />
                </span>
              }
              label="ელ-ფოსტა"
              value={
                <a
                  href={`mailto:${ownerEmail}`}
                  className="hover:text-primary"
                  onClick={(event) => event.stopPropagation()}
                >
                  {ownerEmail}
                </a>
              }
            />
          ) : null}

          <InstructorEditableContactRow
            className={
              isInline
                ? "border border-slate-200/70 bg-white/90 shadow-sm sm:col-span-2 dark:border-white/10 dark:bg-surface-container/90"
                : undefined
            }
            icon={<MapPin className="size-5 text-primary" />}
            label="ქალაქი"
            value={
              instructor.city?.trim() ||
              (isOwner ? "დაამატე ქალაქი" : "მითითებული არ არის")
            }
          />

          {!isOwner ? (
            <InstructorEditableContactRow
              className={
                isInline
                  ? "border border-primary/20 bg-primary/[0.04] shadow-sm sm:col-span-2 dark:bg-primary/10"
                  : "border border-primary/15 bg-primary/[0.04]"
              }
              icon={
                <span className="flex size-full items-center justify-center rounded-lg bg-primary/10">
                  <Banknote className="size-5 text-primary" />
                </span>
              }
              label="ფიქსირებული საფასური"
              value={
                instructor.hourlyRate != null ? (
                  <span>
                    <span className="font-bold text-primary">
                      ₾{instructor.hourlyRate}
                    </span>
                  </span>
                ) : (
                  "მითითებული არ არის"
                )
              }
            />
          ) : null}
        </div>

        {isOwner ? (
          <p className="mt-4 text-xs text-on-surface-variant sm:hidden">
            რედაქტირებისთვის დააჭირე ველს — გაიხსნება ფორმა.
          </p>
        ) : !isInline && messageBlock ? (
          <div className="mt-5">{messageBlock}</div>
        ) : null}
      </div>

      {isOwner ? (
        <>
          <PhoneEditDialog
            open={phoneOpen}
            onOpenChange={setPhoneOpen}
            initialValue={phone}
          />
          <WorkingHoursEditDialog
            open={workingHoursOpen}
            onOpenChange={setWorkingHoursOpen}
            initialValue={workingHours}
          />
        </>
      ) : null}
    </>
  );
}
