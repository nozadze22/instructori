"use client";

import { Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  profileInputClass,
  profileTextareaClass,
} from "@/features/profile/components/user-profile/user-profile-styles";

export type UserProfileDetailsDraft = {
  bio: string;
  phone: string;
  city: string;
};

export function UserProfilePersonalInfoSection({
  fullName,
  email,
  detailsDraft,
  onDetailsChange,
  hasDetailsChanges,
  isSavingDetails,
  onSaveDetails,
}: {
  fullName: string;
  email: string;
  detailsDraft: UserProfileDetailsDraft;
  onDetailsChange: (draft: UserProfileDetailsDraft) => void;
  hasDetailsChanges: boolean;
  isSavingDetails: boolean;
  onSaveDetails: () => void;
}) {
  return (
    <div
      id="profile-personal-info"
      className="scroll-mt-24 rounded-2xl border border-slate-200/80 bg-surface-low/95 p-6 shadow-lg shadow-slate-900/[0.04] sm:p-8"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-4">
        <h2 className="text-lg font-semibold text-foreground">
          პირადი ინფორმაცია
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2">
          <label
            htmlFor="profile-full-name"
            className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
          >
            სრული სახელი
          </label>
          <Input
            id="profile-full-name"
            readOnly
            value={fullName}
            className={profileInputClass}
          />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <label
            htmlFor="profile-email"
            className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
          >
            ელ-ფოსტა
          </label>
          <Input
            id="profile-email"
            readOnly
            type="email"
            value={email}
            className={profileInputClass}
          />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <label
            htmlFor="profile-bio"
            className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
          >
            ბიო
          </label>
          <Textarea
            id="profile-bio"
            value={detailsDraft.bio}
            onChange={(event) =>
              onDetailsChange({ ...detailsDraft, bio: event.target.value })
            }
            placeholder="მოკლედ აღწერე შენს შესახებ..."
            className={profileTextareaClass}
          />
        </div>
        {(
          [
            {
              key: "phone" as const,
              label: "ტელეფონი",
              id: "profile-phone",
              placeholder: "+995 5XX XXX XXX",
              type: "tel" as const,
            },
            {
              key: "city" as const,
              label: "ქალაქი",
              id: "profile-city",
              placeholder: "მაგ. თბილისი",
              type: "text" as const,
            },
          ] as const
        ).map(({ key, label, id, placeholder, type }) => (
          <div className="space-y-2" key={key}>
            <label
              htmlFor={id}
              className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
            >
              {label}
            </label>
            <Input
              id={id}
              type={type}
              value={detailsDraft[key]}
              placeholder={placeholder}
              onChange={(event) =>
                onDetailsChange({ ...detailsDraft, [key]: event.target.value })
              }
              className={profileInputClass}
            />
          </div>
        ))}
      </div>

      {hasDetailsChanges ? (
        <Button
          type="button"
          className="mt-6 cursor-pointer rounded-xl shadow-lg shadow-primary/10"
          disabled={isSavingDetails}
          onClick={onSaveDetails}
        >
          <Check className="size-4" />
          {isSavingDetails ? "ინახება..." : "დეტალების შენახვა"}
        </Button>
      ) : null}
    </div>
  );
}