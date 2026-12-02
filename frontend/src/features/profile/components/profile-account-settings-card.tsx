import Link from "next/link";
import { LockKeyhole, Settings, Shield } from "lucide-react";

import { Button } from "@/components/ui/button";

export function ProfileAccountSettingsCard() {
  return (
    <div className="rounded-2xl border border-white/10 bg-surface-container-low p-5 shadow-sm">
      <div className="mb-3 flex items-center gap-2">
        <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Shield className="size-4" />
        </span>
        <h3 className="text-base font-semibold text-on-surface">
          ანგარიშის მართვა
        </h3>
      </div>
      <p className="mb-4 text-sm leading-relaxed text-on-surface-variant">
        პაროლის შეცვლა, დროებითი დევაქტივაცია ან ანგარიშის სამუდამო წაშლა.
      </p>
      <div className="flex flex-col gap-2">
        <Button
          type="button"
          variant="outline"
          className="h-10 w-full justify-start gap-2 rounded-xl border-white/12"
          render={<Link href="/profile/change-password" />}
        >
          <LockKeyhole className="size-4" />
          პაროლის შეცვლა
        </Button>
        <Button
          type="button"
          className="h-10 w-full justify-start gap-2 rounded-xl"
          render={<Link href="/profile/settings" />}
        >
          <Settings className="size-4" />
          ანგარიშის პარამეტრები
        </Button>
      </div>
    </div>
  );
}