"use client";

import Link from "next/link";
import { ChevronDown, Home, KeyRound, Target, Trophy } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import type { InstructorGroup } from "@/features/profile/api/profile";
import { ProfileAccountSettingsCard } from "@/features/profile/components/profile-account-settings-card";
import { LinkedInstructorCard } from "@/features/profile/components/user-profile/linked-instructor-card";
import { cn } from "@/lib/utils";

type StudentSession = {
  id: string;
  startedAt: string;
  endedAt: string | null;
  route: { title: string };
  _count: { mistakes: number };
};

export function UserProfileSidebarSection({
  city,
  instructorGroup,
  isGroupOpen,
  onGroupOpenChange,
  instructorCode,
  onInstructorCodeChange,
  onJoinGroup,
  isJoiningGroup,
  studentSessions,
}: {
  city?: string | null;
  instructorGroup?: InstructorGroup;
  isGroupOpen: boolean;
  onGroupOpenChange: (open: boolean) => void;
  instructorCode: string;
  onInstructorCodeChange: (code: string) => void;
  onJoinGroup: () => void;
  isJoiningGroup: boolean;
  studentSessions: StudentSession[];
}) {
  const completedSessions = studentSessions.filter((session) => session.endedAt);

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-2xl border border-white/5 bg-surface-low/90 p-6 shadow-xl shadow-black/5 backdrop-blur-sm">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-semibold tracking-wider text-primary uppercase">
            ჩემი საგამოცდო მიზანი
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-surface-container px-2.5 py-1.5 text-xs text-muted-foreground">
            <Target className="size-3.5 text-primary" />
            {city || "ქალაქი არ არის არჩეული"}
          </span>
        </div>
        <div className="mt-4 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-foreground">
              პრაქტიკული გამოცდა
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              მიზნის თარიღი ჯერ არ არის მითითებული
            </p>
          </div>
          <div className="rounded-xl bg-primary/10 p-3 text-primary">
            <Trophy className="size-5" />
          </div>
        </div>
      </div>

      <div id="profile-instructor-group" className="scroll-mt-24">
        <Collapsible
          open={isGroupOpen}
          onOpenChange={onGroupOpenChange}
          className="rounded-2xl border border-white/5 bg-surface-low/90 p-6 shadow-xl shadow-black/5 backdrop-blur-sm"
        >
          <CollapsibleTrigger className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl text-left transition-colors hover:text-primary">
            <span className="flex items-center gap-2">
              <KeyRound className="size-4 text-primary" />
              <span className="text-base font-semibold text-foreground">
                ინსტრუქტორის ჯგუფი
              </span>
            </span>
            <ChevronDown
              className={cn(
                "size-4 text-muted-foreground transition-transform",
                isGroupOpen && "rotate-180",
              )}
            />
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-4 text-sm">
            {instructorGroup?.instructor ? (
              <LinkedInstructorCard instructor={instructorGroup.instructor} />
            ) : (
              <div className="space-y-3">
                <p className="text-sm leading-5 text-muted-foreground">
                  თუ ინსტრუქტორმა კოდი გამოგიგზავნა, შეიყვანე აქ და მის ჯგუფს
                  შეუერთდები. კოდი 8 ასო-რიცხვია — დააკოპირე ინსტრუქტორის
                  პროფილიდან (0 და O, D არ აერიოს).
                </p>
                <div className="flex gap-2">
                  <Input
                    value={instructorCode}
                    onChange={(event) =>
                      onInstructorCodeChange(event.target.value.toUpperCase())
                    }
                    placeholder="მაგ. CDAA5FCD"
                    className="h-11 rounded-xl border-white/10 bg-surface-container/80 font-mono uppercase tracking-widest transition-colors focus:border-primary/50"
                    maxLength={8}
                    autoComplete="off"
                    spellCheck={false}
                  />
                  <Button
                    type="button"
                    disabled={!instructorCode.trim() || isJoiningGroup}
                    onClick={onJoinGroup}
                    className="shrink-0 cursor-pointer rounded-xl shadow-lg shadow-primary/10 transition-transform hover:-translate-y-0.5"
                  >
                    {isJoiningGroup ? "მოწმდება..." : "დადასტურება"}
                  </Button>
                </div>
              </div>
            )}
          </CollapsibleContent>
        </Collapsible>
      </div>

      <div className="rounded-2xl border border-white/5 bg-surface-low/90 p-6 shadow-xl shadow-black/5 backdrop-blur-sm">
        <h3 className="text-base font-semibold text-foreground">
          ბოლო პრაქტიკები
        </h3>
        {completedSessions.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            ინსტრუქტორის მიერ ჩაწერილი პრაქტიკები აქ გამოჩნდება.
          </p>
        ) : (
          <ul className="mt-4 space-y-2">
            {completedSessions.slice(0, 6).map((session) => {
              let dateLabel = session.startedAt;
              try {
                dateLabel = new Intl.DateTimeFormat("ka-GE", {
                  day: "2-digit",
                  month: "short",
                }).format(new Date(session.startedAt));
              } catch {
                // keep raw
              }
              return (
                <li key={session.id}>
                  <Link
                    href={`/practice/${session.id}/summary`}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-surface-container px-3 py-2.5 transition-colors hover:bg-primary/10"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {session.route.title}
                      </p>
                      <p className="text-xs text-muted-foreground">{dateLabel}</p>
                    </div>
                    <span className="shrink-0 rounded-lg bg-primary/12 px-2 py-1 text-xs font-semibold text-primary">
                      {session._count.mistakes} შეცდომა
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <ProfileAccountSettingsCard />

      <Button
        nativeButton={false}
        render={<Link href="/" />}
        variant="outline"
        className={cn(
          "w-full cursor-pointer rounded-xl border-white/10 transition-colors hover:border-primary/40 hover:bg-surface-container",
        )}
      >
        <Home className="size-4" />
        მთავარი გვერდი
      </Button>
    </div>
  );
}