import Link from "next/link";
import { MessageSquare, Star, UserRound as UserRoundIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

export function LinkedInstructorCard({
  instructor,
}: {
  instructor: {
    id: string;
    fullName: string;
    email: string;
  };
}) {
  const profileHref = `/instructors/${instructor.id}`;
  const messagesHref = `/messages?with=${encodeURIComponent(instructor.id)}`;
  const reviewHref = `${profileHref}#instructor-reviews`;

  return (
    <div className="rounded-xl border border-primary/15 bg-primary/8 p-4">
      <p className="text-xs font-medium text-muted-foreground">შენი ინსტრუქტორი</p>
      <Link
        href={profileHref}
        className="mt-2 block font-semibold text-foreground transition-colors hover:text-primary"
      >
        {instructor.fullName}
      </Link>
      <p className="mt-1 text-xs text-muted-foreground">{instructor.email}</p>
      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          nativeButton={false}
          className="h-10 w-full rounded-xl border-slate-200/90 bg-white/80 text-xs font-semibold shadow-sm dark:border-white/12 dark:bg-surface-container"
          render={<Link href={profileHref} />}
        >
          <UserRoundIcon className="size-3.5" />
          პროფილი
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          nativeButton={false}
          className="h-10 w-full rounded-xl border-slate-200/90 bg-white/80 text-xs font-semibold shadow-sm dark:border-white/12 dark:bg-surface-container"
          render={<Link href={messagesHref} />}
        >
          <MessageSquare className="size-3.5" />
          შეტყობინება
        </Button>
        <Button
          type="button"
          size="sm"
          nativeButton={false}
          className="h-10 w-full rounded-xl text-xs font-semibold shadow-md shadow-primary/15"
          render={<Link href={reviewHref} />}
        >
          <Star className="size-3.5" />
          შეფასება
        </Button>
      </div>
    </div>
  );
}