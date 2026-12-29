"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  BookOpenCheck,
  Home,
  GraduationCap,
  Headphones,
  LayoutDashboard,
  Map,
  CalendarClock,
  MapPinned,
  Mail,
  Megaphone,
  Package,
  Receipt,
  ShieldPlus,
  TriangleAlert,
  Users,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useGetMe } from "@/features/auth/login/hooks/login";
import { useGetProfile } from "@/features/profile/hooks/profile";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/admin", label: "დაშბორდი", icon: LayoutDashboard, exact: true },
  { href: "/admin/users", label: "ინსტრუქტორები", icon: Users },
  {
    href: "/admin/support",
    label: "მხარდაჭერა",
    icon: Headphones,
  },
  { href: "/admin/students", label: "მოსწავლეები", icon: GraduationCap },
  { href: "/admin/routes", label: "მარშრუტები", icon: Map },
  { href: "/admin/regions", label: "რეგიონები", icon: MapPinned },
  { href: "/admin/exam-slots", label: "თავისუფალი ადგილები", icon: CalendarClock },
  {
    href: "/admin/mistake-catalog",
    label: "შეცდომები",
    icon: TriangleAlert,
  },
  {
    href: "/admin/quizzes",
    label: "ვიქტორინები",
    icon: BookOpenCheck,
  },
  {
    href: "/admin/system-messages",
    label: "სისტემური შეტყობინება",
    icon: Megaphone,
  },
  {
    href: "/admin/ai-knowledge",
    label: "AI ცოდნა",
    icon: BookOpen,
  },
  {
    href: "/admin/packages",
    label: "პაკეტები",
    icon: Package,
  },
  {
    href: "/admin/invoices",
    label: "ინვოისები",
    icon: Receipt,
  },
  { href: "/admin/emails", label: "ელფოსტა", icon: Mail },
  { href: "/admin/create", label: "ადმინის შექმნა", icon: ShieldPlus },
] as const;

type AdminSidebarProps = {
  mobileOpen: boolean;
  onMobileOpenChange: (open: boolean) => void;
};

function AdminSidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { data: me } = useGetMe();
  const { data: profile } = useGetProfile({ enabled: !!me });

  const initials =
    me?.fullName
      .split(" ")
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() ?? "AD";

  return (
  <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 px-2 pb-4">
        <Link
          href="/admin"
          onClick={onNavigate}
          className="text-xl font-semibold tracking-tight text-primary"
        >
          Instructorebi
        </Link>
        <p className="mt-1 text-[11px] font-semibold tracking-[0.2em] text-muted-foreground uppercase opacity-70">
          Enterprise Tier
        </p>
      </div>

      <ScrollArea className="min-h-0 flex-1">
        <nav className="flex flex-col gap-1.5 pr-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              "exact" in item && item.exact
                ? pathname === item.href
                : pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200 active:scale-[0.98]",
                  active
                    ? "bg-primary-container text-on-primary-container"
                    : "text-muted-foreground hover:bg-white/5 hover:text-foreground",
                )}
              >
                <Icon className="size-5 shrink-0" />
                {item.label}
              </Link>
            );
          })}

          <Link
            href="/marshrutebi"
            onClick={onNavigate}
            className={cn(
              "mt-2 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200 active:scale-[0.98]",
              pathname === "/marshrutebi" || pathname.startsWith("/marshrutebi/")
                ? "bg-primary-container text-on-primary-container"
                : "text-muted-foreground hover:bg-white/5 hover:text-foreground",
            )}
          >
            <Home className="size-5 shrink-0" />
            Homepage
          </Link>
        </nav>
      </ScrollArea>

      <div className="mt-2 flex shrink-0 items-center gap-3 border-t border-white/5 px-2 pt-4">
        <Avatar className="size-10">
          {profile?.avatarUrl ? (
            <AvatarImage src={profile.avatarUrl} alt={me?.fullName ?? "Admin"} />
          ) : null}
          <AvatarFallback className="bg-primary/15 text-xs font-semibold text-primary">
            {initials}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold">
            {me?.fullName ?? "ადმინისტრატორი"}
          </p>
          <p className="text-[10px] text-muted-foreground">სტატუსი: ონლაინ</p>
        </div>
      </div>
    </div>
  );
}

export function AdminSidebar({
  mobileOpen,
  onMobileOpenChange,
}: AdminSidebarProps) {
  return (
    <>
      <aside className="fixed top-0 left-0 z-40 hidden h-dvh w-64 flex-col overflow-hidden border-r border-white/10 bg-surface-low/80 p-4 shadow-xl backdrop-blur-xl lg:flex">
        <AdminSidebarBody />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={onMobileOpenChange}>
        <SheetContent
          side="left"
          showCloseButton
          className="w-72 max-w-[85vw] gap-0 border-white/10 bg-surface-low p-4"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>ადმინ მენიუ</SheetTitle>
            <SheetDescription>ნავიგაცია ადმინ პანელში</SheetDescription>
          </SheetHeader>
          <div className="flex h-full min-h-0 flex-col">
            <AdminSidebarBody onNavigate={() => onMobileOpenChange(false)} />
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
