import type { LucideIcon } from "lucide-react";
import {
  BookOpenCheck,
  Bot,
  CalendarClock,
  ClipboardList,
  Contact,
  Home,
  Info,
  Map,
  Package,
  Users,
} from "lucide-react";

import type { AccessStatus, Role } from "@/features/auth/login/api/login";
import { cn } from "@/lib/utils";

export type NavbarLinkKey =
  | "home"
  | "routes"
  | "instructors"
  | "theory"
  | "kvizi"
  | "examSlots"
  | "assistant"
  | "about"
  | "contact"
  | "packages";

export type NavbarLink = {
  labelKey: NavbarLinkKey;
  href: string;
  icon?: LucideIcon;
  visibility: "guest" | "user" | "student" | "always";
};

export const navbarLinks: NavbarLink[] = [
  { labelKey: "home", href: "/", icon: Home, visibility: "guest" },
  { labelKey: "routes", href: "/marshrutebi", icon: Map, visibility: "user" },
  {
    labelKey: "instructors",
    href: "/instructors",
    icon: Users,
    visibility: "student",
  },
  {
    labelKey: "theory",
    href: "/theory",
    icon: BookOpenCheck,
    visibility: "always",
  },
  {
    labelKey: "kvizi",
    href: "/kvizi",
    icon: ClipboardList,
    visibility: "always",
  },
  {
    labelKey: "examSlots",
    href: "/gamocdis-adgilebi",
    icon: CalendarClock,
    visibility: "always",
  },
  {
    labelKey: "assistant",
    href: "/asistenti",
    icon: Bot,
    visibility: "user",
  },
  { labelKey: "about", href: "/about", icon: Info, visibility: "guest" },
  { labelKey: "contact", href: "/contact", icon: Contact, visibility: "always" },
];

/** მიმდინარე გვერდი თუ ემთხვევა nav ბმულს (მთავარი = მხოლოდ `/`). */
export function isNavbarLinkActive(pathname: string, href: string): boolean {
  const path = pathname.split("?")[0]?.split("#")[0] ?? pathname;
  if (href === "/") return path === "/";
  return path === href || path.startsWith(`${href}/`);
}

/** დესკტოპ navbar — აქტიური გვერდი ქვედა ხაზით (არ იჭრება h-16 header-ში). */
export function desktopNavLinkClass(active: boolean) {
  return cn(
    "inline-flex items-center border-b-2 pb-0.5 text-sm font-medium transition-colors",
    active
      ? "border-primary font-semibold text-primary"
      : "border-transparent text-muted-foreground hover:border-primary/35 hover:text-primary",
  );
}

/** მობილური sheet მენიუ */
export function mobileNavLinkClass(active: boolean) {
  return cn(
    "flex items-center gap-3 rounded-lg border-l-4 px-3 py-2.5 text-sm transition-colors",
    active
      ? "border-primary bg-primary/12 font-semibold text-primary"
      : "border-transparent text-foreground hover:border-primary/30 hover:bg-accent hover:text-primary",
  );
}

export function visibleNavbarLinks(
  isLoggedIn: boolean,
  role?: Role | null,
  accessStatus?: AccessStatus | null,
) {
  if (
    isLoggedIn &&
    role === "INSTRUCTOR" &&
    accessStatus === "PENDING"
  ) {
    return [
      { labelKey: "home", href: "/", icon: Home, visibility: "always" as const },
      {
        labelKey: "packages" as NavbarLinkKey,
        href: "/packages",
        icon: Package,
        visibility: "always" as const,
      },
      ...navbarLinks.filter(
        (link) => link.href === "/about" || link.href === "/contact",
      ),
    ];
  }

  if (isLoggedIn && role === "USER") {
    return navbarLinks.filter(
      (link) =>
        link.visibility === "always" ||
        link.visibility === "student" ||
        link.visibility === "user",
    );
  }

  return navbarLinks.filter((link) => {
    if (link.visibility === "always") return true;
    if (link.visibility === "user") return isLoggedIn;
    return !isLoggedIn;
  });
}
