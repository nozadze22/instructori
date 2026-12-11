import Link from "next/link";

import { cn } from "@/lib/utils";

export function LoginForgotPasswordLink({
  className,
  onNavigate,
}: {
  className?: string;
  onNavigate?: () => void;
}) {
  return (
    <Link
      href="/forgot-password"
      onClick={onNavigate}
      className={cn(
        "inline-flex shrink-0 text-xs font-semibold text-primary underline-offset-4 transition-colors hover:text-primary/90 hover:underline",
        className,
      )}
    >
      დაგავიწყდა პაროლი?
    </Link>
  );
}