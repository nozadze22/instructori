import { Mail, MapPin, Phone, type LucideIcon } from "lucide-react";

import {
  APP_CONTACT_ADDRESS,
  APP_CONTACT_ADDRESS_MAP_URL,
  APP_CONTACT_EMAIL,
  APP_CONTACT_PHONE_DISPLAY,
  APP_CONTACT_PHONE_TEL,
} from "@/lib/site-config";
import { cn } from "@/lib/utils";

export type PublicContactChannel = {
  icon: LucideIcon;
  label: string;
  value: string;
  href: string;
  external?: boolean;
};

export const PUBLIC_CONTACT_CHANNELS: PublicContactChannel[] = [
  {
    icon: Mail,
    label: "ელ-ფოსტა",
    value: APP_CONTACT_EMAIL,
    href: `mailto:${APP_CONTACT_EMAIL}`,
  },
  {
    icon: Phone,
    label: "მობილური",
    value: APP_CONTACT_PHONE_DISPLAY,
    href: APP_CONTACT_PHONE_TEL,
  },
  {
    icon: MapPin,
    label: "მისამართი",
    value: APP_CONTACT_ADDRESS,
    href: APP_CONTACT_ADDRESS_MAP_URL,
    external: true,
  },
];

type PublicContactChannelsProps = {
  title?: string;
  className?: string;
  /** Marketing contact page (glass). About page uses "plain". */
  variant?: "glass" | "plain";
};

export function PublicContactChannels({
  title = "საკონტაქტო ინფორმაცია",
  className,
  variant = "plain",
}: PublicContactChannelsProps) {
  const isGlass = variant === "glass";

  return (
    <div className={className}>
      <h3
        className={cn(
          "mb-5 font-bold tracking-tight",
          isGlass ? "text-xl text-foreground" : "text-lg text-slate-900 dark:text-white",
        )}
      >
        {title}
      </h3>
      <ul className="space-y-4">
        {PUBLIC_CONTACT_CHANNELS.map(({ icon: Icon, label, value, href, external }) => (
          <li key={label}>
            <a
              href={href}
              target={external ? "_blank" : undefined}
              rel={external ? "noopener noreferrer" : undefined}
              className={cn(
                "group flex items-start gap-4 rounded-2xl border p-3 transition-all duration-200",
                isGlass
                  ? "border-transparent hover:-translate-y-0.5 hover:border-white/10 hover:bg-white/5"
                  : "border-slate-200 bg-slate-50 hover:border-sky-200 hover:bg-sky-50/80 dark:border-slate-700 dark:bg-slate-900/60 dark:hover:border-sky-800",
              )}
            >
              <div
                className={cn(
                  "flex size-11 shrink-0 items-center justify-center rounded-xl",
                  isGlass
                    ? "border border-primary/20 bg-linear-to-br from-primary/20 to-primary/5 text-primary"
                    : "bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300",
                )}
              >
                <Icon className="size-5" aria-hidden />
              </div>
              <div className="min-w-0 pt-0.5">
                <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  {label}
                </p>
                <p className="mt-1 font-semibold break-words text-foreground">
                  {value}
                </p>
              </div>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}