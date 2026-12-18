"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpenCheck,
  Bookmark,
  ChevronRight,
  ClipboardList,
  History,
  LogOut,
  Map,
  Headphones,
  MessageSquare,
  Package,
  Receipt,
  Settings,
  Shield,
  Users,
  UserRound,
  type LucideIcon,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import type { AuthUser } from "@/features/auth/login/api/login";
import { useLogout } from "@/features/auth/login/hooks/login";
import { useChatDrawer } from "@/features/chat/components/chat-drawer-context";
import { useGetProfile } from "@/features/profile/hooks/profile";
import { useIsMobile } from "@/hooks/use-mobile";
import { appHomeForUser, isAdminUser, isAppUser } from "@/lib/auth-paths";
import { userDisplayName, userInitials } from "@/lib/user-display";
import { cn } from "@/lib/utils";

type NavbarUserMenuProps = {
  user: AuthUser;
};

type UserMenuMode = "dropdown" | "sheet";

type UserMenuNavRowProps = {
  mode: UserMenuMode;
  label: string;
  icon: LucideIcon;
  iconMuted?: boolean;
  iconPrimary?: boolean;
  destructive?: boolean;
  disabled?: boolean;
  onClick: () => void;
};

const navRowClass =
  "group/item flex w-full cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-primary/40";

function UserMenuNavRow({
  mode,
  label,
  icon: Icon,
  iconMuted,
  iconPrimary,
  destructive,
  disabled,
  onClick,
}: UserMenuNavRowProps) {
  const iconWrapClass = cn(
    "flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors",
    destructive
      ? "bg-destructive/10 text-destructive"
      : iconPrimary
        ? "bg-primary/10 text-primary group-focus/item:bg-primary/20"
        : "bg-white/5 text-muted-foreground group-focus/item:bg-primary/15 group-focus/item:text-primary",
  );

  const body = (
    <>
      <span className={iconWrapClass}>
        <Icon className={cn("size-4", iconMuted && !destructive && "opacity-70")} />
      </span>
      <span
        className={cn(
          "flex-1 text-sm font-medium",
          destructive && "text-destructive",
        )}
      >
        {label}
      </span>
      {!destructive ? (
        <ChevronRight className="size-3.5 text-muted-foreground opacity-0 transition-opacity group-hover/item:opacity-100 group-focus/item:opacity-100" />
      ) : null}
    </>
  );

  if (mode === "sheet") {
    return (
      <button
        type="button"
        disabled={disabled}
        className={cn(
          navRowClass,
          destructive
            ? "focus-visible:ring-destructive/30 active:bg-destructive/15"
            : "active:bg-primary/10",
          disabled && "pointer-events-none opacity-50",
        )}
        onClick={onClick}
      >
        {body}
      </button>
    );
  }

  return (
    <DropdownMenuItem
      variant={destructive ? "destructive" : "default"}
      disabled={disabled}
      className={cn(
        navRowClass,
        destructive ? "focus:bg-destructive/15" : "focus:bg-primary/10",
      )}
      onClick={onClick}
    >
      {body}
    </DropdownMenuItem>
  );
}

type UserMenuPanelProps = {
  mode: UserMenuMode;
  user: AuthUser;
  profile?: { avatarUrl?: string | null };
  displayName: string;
  initials: string;
  statusLabel: string;
  isAdmin: boolean;
  appUser: boolean;
  isPendingAccess: boolean;
  primaryHref: string;
  primaryLabel: string;
  PrimaryIcon: LucideIcon;
  logoutPending: boolean;
  onClose: () => void;
  onLogout: () => void;
  onOpenMessages: () => void;
};

function UserMenuPanel({
  mode,
  user,
  profile,
  displayName,
  initials,
  statusLabel,
  isAdmin,
  appUser,
  isPendingAccess,
  primaryHref,
  primaryLabel,
  PrimaryIcon,
  logoutPending,
  onClose,
  onLogout,
  onOpenMessages,
}: UserMenuPanelProps) {
  const router = useRouter();

  function go(href: string) {
    onClose();
    router.push(href);
  }

  function openMessages() {
    onClose();
    onOpenMessages();
  }

  function logout() {
    onClose();
    onLogout();
  }

  const Separator = mode === "dropdown" ? DropdownMenuSeparator : MenuRule;

  return (
    <>
      <div className="relative shrink-0 overflow-hidden px-4 pt-4 pb-3">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,color-mix(in_oklch,var(--primary)_22%,transparent),transparent_60%)]" />
        <div className="relative flex items-center gap-3">
          <Avatar className="size-12 ring-2 ring-primary/30 ring-offset-2 ring-offset-surface-low">
            {profile?.avatarUrl ? (
              <AvatarImage src={profile.avatarUrl} alt={displayName} />
            ) : null}
            <AvatarFallback className="bg-linear-to-br from-primary/30 to-primary-container/40 text-sm font-semibold text-primary">
              {initials || <UserRound className="size-5" />}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold tracking-tight text-foreground">
              {displayName}
            </p>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              {user.email}
            </p>
            <span
              className={cn(
                "mt-2 inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase",
                isAdmin || user.accessStatus === "ACTIVE"
                  ? "bg-primary/15 text-primary"
                  : isPendingAccess
                    ? "bg-amber-500/15 text-amber-300"
                    : "bg-destructive/15 text-destructive",
              )}
            >
              {statusLabel}
            </span>
          </div>
        </div>
      </div>

      <div className="popover-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <Separator className="mx-0 bg-white/8" />

        <div className="space-y-1 p-2">
          <UserMenuNavRow
            mode={mode}
            label={primaryLabel}
            icon={PrimaryIcon}
            iconPrimary
            onClick={() => go(primaryHref)}
          />

          {!isAdmin ? (
            <>
              <UserMenuNavRow
                mode={mode}
                label="თეორია"
                icon={BookOpenCheck}
                iconMuted
                onClick={() => go("/theory")}
              />
              <UserMenuNavRow
                mode={mode}
                label="ქვიზი"
                icon={ClipboardList}
                iconMuted
                onClick={() => go("/kvizi")}
              />
            </>
          ) : null}

          {appUser && user.accessStatus === "ACTIVE" ? (
            <UserMenuNavRow
              mode={mode}
              label="გავლილი პროგრამები"
              icon={History}
              iconMuted
              onClick={() => go("/theory/history")}
            />
          ) : null}

          {!isAdmin ? (
            <>
              {!appUser && user.accessStatus === "ACTIVE" ? (
                <UserMenuNavRow
                  mode={mode}
                  label="ჩემი მარშრუტები"
                  icon={Bookmark}
                  iconMuted
                  onClick={() => go("/chemi-marshrutebi")}
                />
              ) : null}

              {!appUser && user.accessStatus === "ACTIVE" ? (
                <>
                  <UserMenuNavRow
                    mode={mode}
                    label="ჩემი სტუდენტები"
                    icon={Users}
                    iconMuted
                    onClick={() => go("/my-students")}
                  />
                  <UserMenuNavRow
                    mode={mode}
                    label="შენიშვნები"
                    icon={ClipboardList}
                    iconMuted
                    onClick={() => go("/notes")}
                  />
                  <UserMenuNavRow
                    mode={mode}
                    label="შეტყობინებები"
                    icon={MessageSquare}
                    iconMuted
                    onClick={openMessages}
                  />
                </>
              ) : null}

              {appUser && user.accessStatus === "ACTIVE" ? (
                <UserMenuNavRow
                  mode={mode}
                  label="შეტყობინებები"
                  icon={MessageSquare}
                  iconMuted
                  onClick={openMessages}
                />
              ) : null}

              {!appUser ? (
                <UserMenuNavRow
                  mode={mode}
                  label="ჩემი პაკეტი"
                  icon={Package}
                  iconMuted
                  onClick={() => go("/my-package")}
                />
              ) : null}

              {!appUser ? (
                <UserMenuNavRow
                  mode={mode}
                  label="ინვოისები"
                  icon={Receipt}
                  iconMuted
                  onClick={() => go("/my-invoices")}
                />
              ) : null}

              {!appUser ? (
                <UserMenuNavRow
                  mode={mode}
                  label="მხარდაჭერა"
                  icon={Headphones}
                  iconMuted
                  onClick={() => go("/support")}
                />
              ) : null}

              {user.accessStatus === "ACTIVE" && !isAdmin ? (
                <UserMenuNavRow
                  mode={mode}
                  label="ანგარიშის მართვა"
                  icon={Settings}
                  iconMuted
                  onClick={() => go("/profile/settings")}
                />
              ) : null}

              {isPendingAccess ? (
                <UserMenuNavRow
                  mode={mode}
                  label="კონტაქტი"
                  icon={MessageSquare}
                  iconMuted
                  onClick={() => go("/contact")}
                />
              ) : null}
            </>
          ) : null}
        </div>

        <Separator className="mx-0 bg-white/8" />

        <div className="p-2">
          <UserMenuNavRow
            mode={mode}
            label="გამოსვლა"
            icon={LogOut}
            destructive
            disabled={logoutPending}
            onClick={logout}
          />
        </div>
      </div>
    </>
  );
}

function MenuRule({ className }: { className?: string }) {
  return <div className={cn("h-px shrink-0 bg-white/8", className)} />;
}

function UserMenuAvatar({
  displayName,
  initials,
  avatarUrl,
}: {
  displayName: string;
  initials: string;
  avatarUrl?: string | null;
}) {
  return (
    <Avatar className="pointer-events-none relative size-9 ring-2 ring-primary/35 ring-offset-2 ring-offset-surface">
      {avatarUrl ? <AvatarImage src={avatarUrl} alt={displayName} /> : null}
      <AvatarFallback className="bg-linear-to-br from-primary/25 to-primary-container/30 text-xs font-semibold text-primary">
        {initials || <UserRound className="size-4" />}
      </AvatarFallback>
    </Avatar>
  );
}

function UserMenuTriggerChrome({ children }: { children: ReactNode }) {
  return (
    <>
      <span className="pointer-events-none absolute inset-0 rounded-full bg-primary/25 opacity-0 blur-md transition-opacity duration-300 group-hover:opacity-100 data-popup-open:opacity-100" />
      {children}
    </>
  );
}

const panelSurfaceClass =
  "border border-white/10 bg-surface-low/95 shadow-2xl shadow-black/40 ring-1 ring-primary/10 backdrop-blur-xl";

export function NavbarUserMenu({ user }: NavbarUserMenuProps) {
  const { mutate: logout, isPending } = useLogout();
  const isMobile = useIsMobile();
  const isAdmin = isAdminUser(user);
  const appUser = isAppUser(user);
  const isPendingAccess =
    user.role === "INSTRUCTOR" && user.accessStatus === "PENDING";
  const [menuOpen, setMenuOpen] = useState(false);
  const { data: profile } = useGetProfile({
    enabled: !isPendingAccess && menuOpen,
  });
  const { openChat } = useChatDrawer();

  const displayName = userDisplayName(user);
  const initials = userInitials(user);

  const primaryHref = isAdmin ? "/admin" : appHomeForUser(user);
  const primaryLabel = isAdmin
    ? "ადმინ პანელი"
    : appUser
      ? "პროფილი"
      : isPendingAccess
        ? "მოლოდინი"
        : user.role === "INSTRUCTOR"
          ? "პროფილი"
          : "მარშრუტები";
  const PrimaryIcon = isAdmin
    ? Shield
    : appUser || (user.role === "INSTRUCTOR" && !isPendingAccess)
      ? UserRound
      : Map;

  const statusLabel = isAdmin
    ? "ადმინი"
    : appUser
      ? "მომხმარებელი"
      : isPendingAccess
        ? "მოლოდინში"
        : user.accessStatus === "BLOCKED"
          ? "დაბლოკილი"
          : "ინსტრუქტორი";

  const panelProps: Omit<UserMenuPanelProps, "mode"> = {
    user,
    profile: profile ?? undefined,
    displayName,
    initials,
    statusLabel,
    isAdmin,
    appUser,
    isPendingAccess,
    primaryHref,
    primaryLabel,
    PrimaryIcon,
    logoutPending: isPending,
    onClose: () => setMenuOpen(false),
    onLogout: () => logout(),
    onOpenMessages: () => openChat(),
  };

  const triggerClassName =
    "group relative z-50 inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-primary/50";

  if (isMobile) {
    return (
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetTrigger
          aria-label="ანგარიში"
          className={triggerClassName}
        >
          <UserMenuTriggerChrome>
            <UserMenuAvatar
              displayName={displayName}
              initials={initials}
              avatarUrl={profile?.avatarUrl}
            />
          </UserMenuTriggerChrome>
        </SheetTrigger>
        <SheetContent
          side="bottom"
          className={cn(
            "flex max-h-[min(92dvh,100%)] flex-col gap-0 overflow-hidden rounded-t-2xl p-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]",
            panelSurfaceClass,
          )}
        >
          <UserMenuPanel mode="sheet" {...panelProps} />
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
      <DropdownMenuTrigger className={triggerClassName}>
        <UserMenuTriggerChrome>
          <UserMenuAvatar
            displayName={displayName}
            initials={initials}
            avatarUrl={profile?.avatarUrl}
          />
        </UserMenuTriggerChrome>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={12}
        className={cn(
          "flex min-w-72 max-h-[min(calc(100dvh-4.5rem),var(--available-height,85dvh))] flex-col overflow-hidden rounded-2xl p-0",
          panelSurfaceClass,
        )}
      >
        <UserMenuPanel mode="dropdown" {...panelProps} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}