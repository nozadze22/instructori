"use client";

import { useEffect, useMemo } from "react";
import {
  Ban,
  CheckCircle2,
  Clock3,
  Gift,
  Sparkles,
  Search,
  ShieldCheck,
  UserRound,
  Users,
} from "lucide-react";
import { useQueryState } from "nuqs";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AdminGrantPackageDialog } from "@/features/admin/components/admin-grant-package-dialog";
import { useAdminGrantPackageDialog } from "@/features/admin/hooks/use-admin-grant-package-dialog";
import {
  useAdminUsers,
  useUpdateUserAccess,
} from "@/features/admin/hooks/users";
import {
  ContentPanel,
  PageEyebrow,
  PageFrame,
  PageHeader,
  StatTile,
} from "@/features/instructor/components/page-frame";
import type { AdminUser } from "@/features/admin/api/users";
import type { AccessStatus } from "@/features/auth/login/api/login";
import { searchParams } from "@/lib/search-params";
import { InvoicesPagination } from "@/features/payments/components/invoices-pagination";
import { cn } from "@/lib/utils";

const nuqsOpts = { history: "replace", shallow: true } as const;
const ADMIN_USERS_PAGE_SIZE = 10;

const statusLabel: Record<AccessStatus, string> = {
  PENDING: "მოლოდინში",
  ACTIVE: "აქტიური",
  BLOCKED: "დაბლოკილი",
};

const statusBadgeClass: Record<AccessStatus, string> = {
  ACTIVE: "border-primary/25 bg-primary/12 text-primary",
  PENDING:
    "border-amber-500/35 bg-amber-100 text-amber-900 dark:border-amber-500/25 dark:bg-amber-500/12 dark:text-amber-200",
  BLOCKED: "border-destructive/25 bg-destructive/12 text-destructive",
};

const filterTabs = [
  { value: "all", label: "ყველა" },
  { value: "ACTIVE", label: "აქტიური" },
  { value: "PENDING", label: "მოლოდინში" },
  { value: "BLOCKED", label: "დაბლოკილი" },
  { value: "DELETED", label: "წაშლილი" },
] as const;

type FilterTab = (typeof filterTabs)[number]["value"];

function formatDate(value: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("ka-GE", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function userInitials(fullName: string) {
  return (
    fullName
      .split(" ")
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "IN"
  );
}

function UserStatusBadge({ user }: { user: AdminUser }) {
  if (user.deletedAt) {
    return (
      <Badge
        variant="outline"
        className="rounded-lg border-destructive/25 bg-destructive/10 px-2.5 py-0.5 font-semibold text-destructive"
      >
        წაშლილი
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className={cn(
        "rounded-lg px-2.5 py-0.5 font-semibold",
        statusBadgeClass[user.accessStatus],
      )}
    >
      {statusLabel[user.accessStatus]}
    </Badge>
  );
}

function UserActionButtons({
  user,
  busy,
  onGrant,
  onUpdateAccess,
  compact = false,
}: {
  user: AdminUser;
  busy: boolean;
  onGrant: () => void;
  onUpdateAccess: (accessStatus: AccessStatus) => void;
  compact?: boolean;
}) {
  if (user.deletedAt) {
    return (
      <p className="text-xs text-muted-foreground">
        ანგარიში წაშლილია — მოქმედება არ არის ხელმისაწვდომი.
      </p>
    );
  }

  const hasFreePackage = Boolean(user.activeFreePackageName);
  const btn = cn(
    "h-8 cursor-pointer rounded-lg text-xs",
    compact ? "px-2.5" : "px-3",
  );

  return (
    <div
      className={cn(
        "flex flex-wrap gap-1.5",
        compact ? "justify-start" : "justify-end",
      )}
    >
      <Button
        size="sm"
        variant="outline"
        className={cn(
          btn,
          hasFreePackage
            ? "border-emerald-500/45 bg-emerald-500/12 font-semibold text-emerald-800 ring-1 ring-emerald-500/20 hover:bg-emerald-500/20 dark:text-emerald-100"
            : "border-primary/30 bg-primary/8 text-primary hover:bg-primary/15",
        )}
        disabled={busy}
        title={
          hasFreePackage
            ? `აქტიური უფასო პაკეტი: ${user.activeFreePackageName}`
            : "უფასო პაკეტის მინიჭება"
        }
        onClick={onGrant}
      >
        {hasFreePackage ? (
          <Sparkles className="size-3.5 shrink-0" aria-hidden />
        ) : (
          <Gift className="size-3.5 shrink-0" aria-hidden />
        )}
        <span className={cn(compact && "sm:inline")}>
          {hasFreePackage ? (compact ? "უფასო" : "უფასო აქტიური") : "უფასო"}
        </span>
      </Button>
      {user.accessStatus !== "ACTIVE" ? (
        <Button
          size="sm"
          className={btn}
          disabled={busy}
          onClick={() => onUpdateAccess("ACTIVE")}
        >
          <ShieldCheck className="size-3.5 shrink-0" />
          გახსნა
        </Button>
      ) : null}
      {user.accessStatus !== "PENDING" ? (
        <Button
          size="sm"
          variant="outline"
          className={cn(
            btn,
            "border-amber-500/40 bg-amber-500/10 text-amber-800 hover:bg-amber-500/20 dark:text-amber-200",
          )}
          disabled={busy}
          title="წვდომა მოლოდინში — გადახდამდე შეზღუდული"
          onClick={() => onUpdateAccess("PENDING")}
        >
          <Clock3 className="size-3.5 shrink-0" />
          {compact ? "მოლოდინი" : "მოლოდინში"}
        </Button>
      ) : null}
      {user.accessStatus !== "BLOCKED" ? (
        <Button
          size="sm"
          variant="destructive"
          className={btn}
          disabled={busy}
          onClick={() => onUpdateAccess("BLOCKED")}
        >
          <Ban className="size-3.5 shrink-0" />
          ბლოკი
        </Button>
      ) : null}
    </div>
  );
}

export function AdminUsersTable() {
  const { mutate: updateAccess, isPending, variables } = useUpdateUserAccess();
  const [query, setQuery] = useQueryState(
    "adminUsersQ",
    searchParams.adminUsersQ.withOptions(nuqsOpts),
  );
  const [tab, setTab] = useQueryState(
    "adminUsersTab",
    searchParams.adminUsersTab.withOptions(nuqsOpts),
  );
  const isDeletedTab = tab === "DELETED";
  const { data: activeData, isLoading: activeLoading } = useAdminUsers({
    deleted: false,
  });
  const { data: deletedData, isLoading: deletedLoading } = useAdminUsers({
    deleted: true,
    enabled: isDeletedTab,
  });
  const data = isDeletedTab ? deletedData : activeData;
  const isLoading = isDeletedTab ? deletedLoading : activeLoading;
  const [pageRaw, setPageRaw] = useQueryState(
    "adminUsersPage",
    searchParams.adminUsersPage.withOptions(nuqsOpts),
  );
  const page = Math.max(1, pageRaw);

  const setPage = (next: number) => {
    const value = Math.max(1, next);
    void setPageRaw(value === 1 ? null : value);
  };

  const resetPage = () => {
    void setPageRaw(null);
  };

  const users = useMemo(() => data?.users ?? [], [data?.users]);

  const { grantUser, grantOpen, openGrantDialog, setGrantDialogOpen } =
    useAdminGrantPackageDialog(users, !isLoading && data != null);

  const counts = useMemo(() => {
    const activeUsers = activeData?.users ?? [];
    return {
      all: activeUsers.length,
      ACTIVE: activeUsers.filter((u) => u.accessStatus === "ACTIVE").length,
      PENDING: activeUsers.filter((u) => u.accessStatus === "PENDING").length,
      BLOCKED: activeUsers.filter((u) => u.accessStatus === "BLOCKED").length,
      DELETED: activeData?.deletedCount ?? 0,
    };
  }, [activeData]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((user) => {
      const matchesTab =
        tab === "all" ||
        tab === "DELETED" ||
        user.accessStatus === tab;
      const matchesQuery =
        !q ||
        user.fullName.toLowerCase().includes(q) ||
        user.email.toLowerCase().includes(q);
      return matchesTab && matchesQuery;
    });
  }, [query, tab, users]);

  const totalFiltered = filtered.length;
  const totalPages =
    totalFiltered === 0 ? 0 : Math.ceil(totalFiltered / ADMIN_USERS_PAGE_SIZE);
  const safePage = totalPages > 0 ? Math.min(page, totalPages) : page;
  const pageStart = (safePage - 1) * ADMIN_USERS_PAGE_SIZE;
  const pagedUsers = filtered.slice(
    pageStart,
    pageStart + ADMIN_USERS_PAGE_SIZE,
  );

  useEffect(() => {
    if (totalPages > 0 && page > totalPages) {
      void setPageRaw(totalPages === 1 ? null : totalPages);
    }
  }, [page, setPageRaw, totalPages]);

  return (
    <PageFrame ambient={false}>
      <PageHeader
        eyebrow={
          <PageEyebrow icon={<Users className="size-3.5" />}>
            Admin
          </PageEyebrow>
        }
        title="ინსტრუქტორები"
        description="გახსნა = ანგარიში. უფასო პაკეტი = რეალური წვდომა არჩეული ვადით. ბლოკი = სრული შეზღუდვა."
      />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="სულ"
          value={isLoading ? "—" : counts.all}
          icon={<Users className="size-4" />}
        />
        <StatTile
          label="აქტიური"
          value={isLoading ? "—" : counts.ACTIVE}
          icon={<CheckCircle2 className="size-4" />}
        />
        <StatTile
          label="მოლოდინში"
          value={isLoading ? "—" : counts.PENDING}
          icon={<Clock3 className="size-4" />}
        />
        <StatTile
          label="დაბლოკილი"
          value={isLoading ? "—" : counts.BLOCKED}
          icon={<Ban className="size-4" />}
        />
      </section>

      <ContentPanel bodyClassName="space-y-4">
        <div className="flex flex-col gap-3">
          <InputGroup className="h-11 w-full rounded-xl border-white/10 bg-surface-lowest/90 shadow-none transition-shadow focus-within:border-primary/50 focus-within:shadow-[0_0_18px_rgb(173_198_255/10%)]">
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              value={query}
              onChange={(event) => {
                resetPage();
                void setQuery(event.target.value);
              }}
              placeholder="ძებნა სახელით ან ელფოსტით..."
              className="h-full"
            />
          </InputGroup>

          <Tabs
            value={tab}
            onValueChange={(value) => {
              if (value) {
                resetPage();
                void setTab(value as FilterTab);
              }
            }}
            className="w-full gap-0"
          >
            <TabsList className="grid h-auto min-h-10 w-full grid-cols-2 gap-1 rounded-xl bg-surface-lowest/70 p-1 group-data-horizontal/tabs:h-auto! sm:grid-cols-3 lg:grid-cols-5">
              {filterTabs.map((item) => (
                <TabsTrigger
                  key={item.value}
                  value={item.value}
                  className="h-9 cursor-pointer rounded-lg border-0 px-2 text-xs after:hidden sm:text-sm dark:data-active:border-transparent dark:data-active:bg-primary/15 data-active:bg-primary/15 data-active:text-primary data-active:shadow-none"
                >
                  <span className="whitespace-nowrap">{item.label}</span>
                  <span className="ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-white/10 bg-black/20 px-1 text-[10px] font-semibold tabular-nums text-muted-foreground">
                    {activeLoading && item.value !== "DELETED"
                      ? "—"
                      : item.value === "DELETED" && isDeletedTab && deletedLoading
                        ? "—"
                        : counts[item.value]}
                  </span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        <Separator className="bg-white/8" />

        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-16 rounded-xl" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <Empty className="rounded-2xl border border-dashed border-white/12 bg-surface-lowest/40 py-14">
            <EmptyHeader>
              <EmptyMedia
                variant="icon"
                className="size-14 rounded-2xl border border-primary/20 bg-primary/10 text-primary"
              >
                <UserRound className="size-6" />
              </EmptyMedia>
              <EmptyTitle className="text-lg font-bold tracking-tight">
                {users.length === 0
                  ? "ინსტრუქტორები ჯერ არ არიან"
                  : "შედეგი ვერ მოიძებნა"}
              </EmptyTitle>
              <EmptyDescription className="max-w-sm">
                {users.length === 0
                  ? "როცა ვინმე დარეგისტრირდება, აქ გამოჩნდება."
                  : "შეცვალე ძიება ან ფილტრი."}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <>
            {/* Mobile: stacked cards — no horizontal scroll */}
            <ul className="space-y-3 md:hidden">
              {pagedUsers.map((user) => {
                const busy = isPending && variables?.userId === user.id;
                const hasFreePackage = Boolean(user.activeFreePackageName);

                return (
                  <li
                    key={user.id}
                    className="rounded-2xl border border-white/10 bg-surface-lowest/50 p-3.5 shadow-sm"
                  >
                    <div className="flex items-start gap-3">
                      <Avatar className="size-10 shrink-0 border border-white/10">
                        <AvatarFallback className="bg-primary/12 text-xs font-semibold text-primary">
                          {userInitials(user.fullName)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold tracking-tight">
                          {user.fullName}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {user.email}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          <UserStatusBadge user={user} />
                          {hasFreePackage ? (
                            <Badge
                              variant="outline"
                              title={user.activeFreePackageName ?? undefined}
                              className="max-w-[12rem] truncate rounded-lg border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-200"
                            >
                              უფასო · {user.activeFreePackageName}
                            </Badge>
                          ) : null}
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 border-t border-white/8 pt-3">
                      <UserActionButtons
                        user={user}
                        busy={Boolean(busy)}
                        compact
                        onGrant={() => openGrantDialog(user)}
                        onUpdateAccess={(accessStatus) =>
                          updateAccess({ userId: user.id, accessStatus })
                        }
                      />
                    </div>
                  </li>
                );
              })}
            </ul>

            {/* Desktop table */}
            <div className="admin-scrollbar hidden overflow-x-auto overscroll-x-contain rounded-xl border border-white/8 md:block">
              <Table className="min-w-0 w-full">
                <TableHeader>
                  <TableRow className="border-white/8 hover:bg-transparent">
                    <TableHead className="px-4 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                      ინსტრუქტორი
                    </TableHead>
                    <TableHead className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                      ელფოსტა
                    </TableHead>
                    <TableHead className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                      სტატუსი
                    </TableHead>
                    <TableHead className="hidden text-[11px] font-semibold tracking-wide text-muted-foreground uppercase lg:table-cell">
                      რეგისტრაცია
                    </TableHead>
                    <TableHead className="px-4 text-right text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                      მოქმედება
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pagedUsers.map((user) => {
                    const busy = isPending && variables?.userId === user.id;
                    const hasFreePackage = Boolean(user.activeFreePackageName);

                    return (
                      <TableRow
                        key={user.id}
                        className="border-white/8 transition-colors hover:bg-white/4"
                      >
                        <TableCell className="px-4 py-3">
                          <div className="flex min-w-0 max-w-[14rem] items-center gap-3">
                            <Avatar className="size-9 shrink-0 border border-white/10">
                              <AvatarFallback className="bg-primary/12 text-xs font-semibold text-primary">
                                {userInitials(user.fullName)}
                              </AvatarFallback>
                            </Avatar>
                            <p className="truncate font-medium">
                              {user.fullName}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell className="max-w-[14rem] truncate text-muted-foreground">
                          {user.email}
                        </TableCell>
                        <TableCell>
                          <div className="flex max-w-[16rem] flex-wrap items-center gap-2">
                            <UserStatusBadge user={user} />
                            {hasFreePackage ? (
                              <Badge
                                variant="outline"
                                title={
                                  user.activeFreePackageName ?? undefined
                                }
                                className="max-w-[11rem] truncate rounded-lg border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-200"
                              >
                                უფასო · {user.activeFreePackageName}
                              </Badge>
                            ) : null}
                          </div>
                        </TableCell>
                        <TableCell className="hidden text-sm text-muted-foreground lg:table-cell">
                          {user.deletedAt ? (
                            <span>
                              წაშლა:{" "}
                              <span className="text-foreground/80">
                                {formatDate(user.deletedAt)}
                              </span>
                            </span>
                          ) : (
                            formatDate(user.createdAt)
                          )}
                        </TableCell>
                        <TableCell className="px-4 py-3">
                          <UserActionButtons
                            user={user}
                            busy={Boolean(busy)}
                            onGrant={() => openGrantDialog(user)}
                            onUpdateAccess={(accessStatus) =>
                              updateAccess({
                                userId: user.id,
                                accessStatus,
                              })
                            }
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            <InvoicesPagination
              page={safePage}
              totalPages={totalPages}
              total={totalFiltered}
              totalItemLabel="ინსტრუქტორი"
              onPageChange={setPage}
            />
          </>
        )}
      </ContentPanel>

      <AdminGrantPackageDialog
        open={grantOpen}
        onOpenChange={setGrantDialogOpen}
        user={grantUser}
      />
    </PageFrame>
  );
}
