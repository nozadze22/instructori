"use client";

import { useEffect } from "react";

import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CalendarRange,
  CheckCircle2,
  Clock3,
  Download,
  GraduationCap,
  Link2,
  MailWarning,
  Search,
  UserRound,
  Users,
} from "lucide-react";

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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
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
import {
  downloadAdminStudentsExport,
  type AdminInstructorWithStudentsRow,
  type AdminStudentOrder,
  type AdminStudentPeriod,
  type AdminStudentRow,
  type AdminStudentSort,
} from "@/features/admin/api/students";
import {
  ADMIN_STUDENTS_PAGE_SIZE_OPTIONS,
  useAdminStudentsPagination,
} from "@/features/admin/hooks/use-admin-students-pagination";
import { useAdminStudentsQuery } from "@/features/admin/hooks/use-admin-students-query";
import { useAdminStudents } from "@/features/admin/hooks/students";
import { InvoicesPagination } from "@/features/payments/components/invoices-pagination";
import {
  ContentPanel,
  PageEyebrow,
  PageFrame,
  PageHeader,
  StatTile,
} from "@/features/instructor/components/page-frame";
import type { AccessStatus } from "@/features/auth/login/api/login";
import { cn } from "@/lib/utils";

const accessStatusLabel: Record<AccessStatus, string> = {
  PENDING: "მოლოდინში",
  ACTIVE: "აქტიური",
  BLOCKED: "დაბლოკილი",
};

const accessStatusBadgeClass: Record<AccessStatus, string> = {
  ACTIVE: "border-primary/25 bg-primary/12 text-primary",
  PENDING:
    "border-amber-500/35 bg-amber-100 text-amber-900 dark:border-amber-500/25 dark:bg-amber-500/12 dark:text-amber-200",
  BLOCKED: "border-destructive/25 bg-destructive/12 text-destructive",
};

const filterTabs = [
  { value: "all", label: "ყველა" },
  { value: "CONFIRMED", label: "დარეგისტრირებული" },
  { value: "PENDING_EMAIL", label: "ელფოსტის დადასტურება" },
  { value: "instructors", label: "ინსტრუქტორები" },
] as const;

const periodOptions: { value: AdminStudentPeriod; label: string }[] = [
  { value: "all", label: "ყველა დრო" },
  { value: "7d", label: "ბოლო 7 დღე (ახალი)" },
  { value: "30d", label: "ბოლო 30 დღე" },
  { value: "older", label: "30+ დღის წინ (ძველი)" },
];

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
      .toUpperCase() || "ST"
  );
}

function SortableTableHead({
  label,
  field,
  activeSort,
  activeOrder,
  onSort,
  className,
}: {
  label: string;
  field: AdminStudentSort;
  activeSort: AdminStudentSort;
  activeOrder: AdminStudentOrder;
  onSort: (field: AdminStudentSort) => void;
  className?: string;
}) {
  const isActive = activeSort === field;
  const Icon = !isActive
    ? ArrowUpDown
    : activeOrder === "asc"
      ? ArrowUp
      : ArrowDown;

  return (
    <TableHead className={className}>
      <button
        type="button"
        onClick={() => onSort(field)}
        className="inline-flex cursor-pointer items-center gap-1 rounded-md px-0.5 py-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase transition-colors hover:text-foreground"
      >
        {label}
        <Icon
          className={cn(
            "size-3.5 shrink-0",
            isActive ? "text-primary" : "opacity-60",
          )}
        />
      </button>
    </TableHead>
  );
}

function LinkedInstructorCell({
  instructor,
  compact = false,
}: {
  instructor: NonNullable<AdminStudentRow["linkedInstructor"]>;
  compact?: boolean;
}) {
  return (
    <div className={cn("flex min-w-0 items-center gap-2.5", compact && "mt-1")}>
      <Avatar
        className={cn(
          "border border-white/10",
          compact ? "size-7" : "size-8",
        )}
      >
        <AvatarFallback className="bg-sky-500/12 text-[10px] font-semibold text-sky-700 dark:text-sky-300">
          {userInitials(instructor.fullName)}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <p
          className={cn(
            "truncate font-medium",
            compact ? "text-xs" : "text-sm",
          )}
        >
          {instructor.fullName}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          {instructor.email}
        </p>
      </div>
    </div>
  );
}

function registrationBadge(student: AdminStudentRow) {
  if (student.kind === "PENDING_EMAIL") {
    return (
      <Badge
        variant="outline"
        className="rounded-lg border-amber-500/35 bg-amber-500/10 px-2.5 py-0.5 font-semibold text-amber-900 dark:text-amber-200"
      >
        <MailWarning className="size-3" />
        ელფოსტა არ დადასტურებულა
      </Badge>
    );
  }
  if (student.deletedAt) {
    return (
      <Badge
        variant="outline"
        className="rounded-lg border-destructive/25 bg-destructive/10 px-2.5 py-0.5 font-semibold text-destructive"
      >
        წაშლილი
      </Badge>
    );
  }
  if (student.isDeactivated) {
    return (
      <Badge
        variant="outline"
        className="rounded-lg border-white/15 bg-white/5 px-2.5 py-0.5 font-semibold text-muted-foreground"
      >
        დეაქტივირებული
      </Badge>
    );
  }
  if (student.accessStatus) {
    return (
      <Badge
        variant="outline"
        className={cn(
          "rounded-lg px-2.5 py-0.5 font-semibold",
          accessStatusBadgeClass[student.accessStatus],
        )}
      >
        {accessStatusLabel[student.accessStatus]}
      </Badge>
    );
  }
  return null;
}

function InstructorRowsTable({
  instructors,
  sort,
  order,
  onSort,
}: {
  instructors: AdminInstructorWithStudentsRow[];
  sort: AdminStudentSort;
  order: AdminStudentOrder;
  onSort: (field: AdminStudentSort) => void;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow className="border-white/8 hover:bg-transparent">
          <SortableTableHead
            label="ინსტრუქტორი"
            field="fullName"
            activeSort={sort}
            activeOrder={order}
            onSort={onSort}
            className="px-4"
          />
          <SortableTableHead
            label="კონტაქტი"
            field="email"
            activeSort={sort}
            activeOrder={order}
            onSort={onSort}
            className="hidden md:table-cell"
          />
          <SortableTableHead
            label="მოსწავლეები"
            field="studentCount"
            activeSort={sort}
            activeOrder={order}
            onSort={onSort}
          />
          <TableHead className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
            სტატუსი
          </TableHead>
          <SortableTableHead
            label="ბოლო მოსწავლე"
            field="createdAt"
            activeSort={sort}
            activeOrder={order}
            onSort={onSort}
            className="hidden xl:table-cell"
          />
        </TableRow>
      </TableHeader>
      <TableBody>
        {instructors.map((instructor) => (
          <TableRow
            key={instructor.id}
            className="border-white/8 transition-colors hover:bg-white/4"
          >
            <TableCell className="px-4 py-3">
              <div className="flex items-center gap-3">
                <Avatar className="size-9 border border-white/10">
                  <AvatarFallback className="bg-sky-500/12 text-xs font-semibold text-sky-700 dark:text-sky-300">
                    {userInitials(instructor.fullName)}
                  </AvatarFallback>
                </Avatar>
                <p className="font-medium">{instructor.fullName}</p>
              </div>
            </TableCell>
            <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
              {instructor.email}
            </TableCell>
            <TableCell>
              <Badge variant="outline" className="rounded-lg px-2.5 font-semibold">
                {instructor.studentCount}
              </Badge>
            </TableCell>
            <TableCell>
              <Badge
                variant="outline"
                className={cn(
                  "rounded-lg px-2.5 py-0.5 font-semibold",
                  accessStatusBadgeClass[instructor.accessStatus],
                )}
              >
                {accessStatusLabel[instructor.accessStatus]}
              </Badge>
            </TableCell>
            <TableCell className="hidden text-sm text-muted-foreground xl:table-cell">
              {formatDate(instructor.lastStudentRegisteredAt)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function StudentRowsTable({
  students,
  sort,
  order,
  onSort,
}: {
  students: AdminStudentRow[];
  sort: AdminStudentSort;
  order: AdminStudentOrder;
  onSort: (field: AdminStudentSort) => void;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow className="border-white/8 hover:bg-transparent">
          <SortableTableHead
            label="მოსწავლე"
            field="fullName"
            activeSort={sort}
            activeOrder={order}
            onSort={onSort}
            className="px-4"
          />
          <SortableTableHead
            label="კონტაქტი"
            field="email"
            activeSort={sort}
            activeOrder={order}
            onSort={onSort}
            className="hidden md:table-cell"
          />
          <TableHead className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
            რეგისტრაცია
          </TableHead>
          <SortableTableHead
            label="ინსტრუქტორი"
            field="instructor"
            activeSort={sort}
            activeOrder={order}
            onSort={onSort}
            className="hidden md:table-cell"
          />
          <SortableTableHead
            label="თარიღი"
            field="createdAt"
            activeSort={sort}
            activeOrder={order}
            onSort={onSort}
            className="hidden xl:table-cell"
          />
        </TableRow>
      </TableHeader>
      <TableBody>
        {students.map((student) => (
          <TableRow
            key={`${student.kind}-${student.id}`}
            className="border-white/8 transition-colors hover:bg-white/4"
          >
            <TableCell className="px-4 py-3">
              <div className="flex min-w-[180px] items-center gap-3">
                <Avatar className="size-9 border border-white/10">
                  <AvatarFallback className="bg-primary/12 text-xs font-semibold text-primary">
                    {userInitials(student.fullName)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate font-medium">{student.fullName}</p>
                  <p className="truncate text-xs text-muted-foreground md:hidden">
                    {student.email}
                  </p>
                  {student.linkedInstructor ? (
                    <div className="mt-1.5 md:hidden">
                      <p className="text-[10px] font-semibold tracking-wide text-muted-foreground/80 uppercase">
                        ინსტრუქტორი
                      </p>
                      <LinkedInstructorCell
                        instructor={student.linkedInstructor}
                        compact
                      />
                    </div>
                  ) : null}
                </div>
              </div>
            </TableCell>
            <TableCell className="hidden md:table-cell">
              <div className="space-y-0.5 text-sm">
                <p className="max-w-[240px] truncate text-muted-foreground">
                  {student.email}
                </p>
                <p className="text-xs text-muted-foreground/80">
                  {student.phone ?? "ტელეფონი არ არის"}
                </p>
              </div>
            </TableCell>
            <TableCell>{registrationBadge(student)}</TableCell>
            <TableCell className="hidden md:table-cell">
              {student.linkedInstructor ? (
                <LinkedInstructorCell instructor={student.linkedInstructor} />
              ) : (
                <span className="text-sm text-muted-foreground">—</span>
              )}
            </TableCell>
            <TableCell className="hidden text-sm text-muted-foreground xl:table-cell">
              <div className="space-y-0.5">
                <p>{formatDate(student.createdAt)}</p>
                {student.kind === "PENDING_EMAIL" &&
                student.emailVerificationExpiresAt ? (
                  <p className="text-xs text-amber-700 dark:text-amber-300">
                    ვადა: {formatDate(student.emailVerificationExpiresAt)}
                  </p>
                ) : null}
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export function AdminStudentsTable() {
  const { page, pageSize, setPage, resetPage, setPageSize } =
    useAdminStudentsPagination();
  const {
    searchInput,
    setSearchInput,
    filter,
    setFilter,
    sort,
    setSort,
    order,
    setOrder,
    period,
    setPeriod,
    listParams,
    debouncedQ,
  } = useAdminStudentsQuery(resetPage);

  const { data, isLoading, isFetching } = useAdminStudents(listParams);

  const view = data?.view ?? (filter === "instructors" ? "instructors" : "students");
  const students = data?.students ?? [];
  const instructors = data?.instructors ?? [];
  const counts = data?.counts ?? {
    all: 0,
    CONFIRMED: 0,
    PENDING_EMAIL: 0,
    instructors: 0,
  };
  const analytics = data?.analytics ?? {
    registeredLast7Days: 0,
    registeredLast30Days: 0,
    registeredOlderThan30Days: 0,
  };

  const total = view === "instructors" ? instructors.length : students.length;
  const totalPages = total === 0 ? 0 : Math.ceil(total / pageSize);
  const safePage = totalPages > 0 ? Math.min(page, totalPages) : page;
  const pageStart = (safePage - 1) * pageSize;
  const pageStudents = students.slice(pageStart, pageStart + pageSize);
  const pageInstructors = instructors.slice(pageStart, pageStart + pageSize);

  useEffect(() => {
    if (totalPages > 0 && page > totalPages) {
      void setPage(totalPages);
    }
  }, [page, setPage, totalPages]);

  const periodLabel =
    periodOptions.find((item) => item.value === period)?.label ?? "ყველა დრო";

  function handleSort(field: AdminStudentSort) {
    if (sort === field) {
      setOrder(order === "asc" ? "desc" : "asc");
      return;
    }
    setSort(field);
    setOrder(field === "createdAt" ? "desc" : "asc");
  }

  function handleTabChange(value: string) {
    const next = value as FilterTab;
    setFilter(next);
    if (next === "instructors" && sort === "instructor") {
      setSort("studentCount");
    }
    if (next !== "instructors" && sort === "studentCount") {
      setSort("createdAt");
    }
  }

  function handleExport() {
    if (!data) return;
    downloadAdminStudentsExport(data);
  }

  return (
    <PageFrame ambient={false}>
      <PageHeader
        eyebrow={
          <PageEyebrow icon={<GraduationCap className="size-3.5" />}>
            Admin
          </PageEyebrow>
        }
        title="მოსწავლეები"
        description="ვინ დარეგისტრირდა, ვის ელფოსტა ჯერ არ არის დადასტურებული და რომელ ინსტრუქტორს რამდენი მოსწავლე ჰყავს."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Popover>
              <PopoverTrigger
                render={
                  <Button variant="outline" className="rounded-xl">
                    <CalendarRange className="size-4" />
                    {periodLabel}
                  </Button>
                }
              />
              <PopoverContent className="w-56 p-2" align="end">
                <div className="flex flex-col gap-1">
                  {periodOptions.map((item) => (
                    <Button
                      key={item.value}
                      type="button"
                      variant={period === item.value ? "secondary" : "ghost"}
                      className="h-9 justify-start rounded-lg text-sm"
                      onClick={() => setPeriod(item.value)}
                    >
                      {item.label}
                    </Button>
                  ))}
                </div>
              </PopoverContent>
            </Popover>
            <Button
              type="button"
              variant="outline"
              className="rounded-xl"
              disabled={!data || total === 0}
              onClick={handleExport}
            >
              <Download className="size-4" />
              CSV
            </Button>
          </div>
        }
      />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="სულ"
          value={isLoading ? "—" : counts.all}
          icon={<Users className="size-4" />}
        />
        <StatTile
          label="დარეგისტრირებული"
          value={isLoading ? "—" : counts.CONFIRMED}
          icon={<CheckCircle2 className="size-4" />}
        />
        <StatTile
          label="ელფოსტის მოლოდინი"
          value={isLoading ? "—" : counts.PENDING_EMAIL}
          icon={<Clock3 className="size-4" />}
        />
        <StatTile
          label="ინსტრუქტორები (მოსწავლით)"
          value={isLoading ? "—" : counts.instructors}
          icon={<Link2 className="size-4" />}
        />
      </section>

      <p className="text-sm text-muted-foreground">
        ანალიტიკა: ბოლო 7 დღე —{" "}
        <span className="font-semibold text-foreground tabular-nums">
          {isLoading ? "—" : analytics.registeredLast7Days}
        </span>
        , ბოლო 30 დღე —{" "}
        <span className="font-semibold text-foreground tabular-nums">
          {isLoading ? "—" : analytics.registeredLast30Days}
        </span>
        , ძველი (30+ დღე) —{" "}
        <span className="font-semibold text-foreground tabular-nums">
          {isLoading ? "—" : analytics.registeredOlderThan30Days}
        </span>
      </p>

      <ContentPanel bodyClassName="space-y-4">
        <div className="flex flex-col gap-3">
          <InputGroup className="h-11 w-full rounded-xl border-white/10 bg-surface-lowest/90 shadow-none transition-shadow focus-within:border-primary/50 focus-within:shadow-[0_0_18px_rgb(173_198_255/10%)]">
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder={
                filter === "instructors"
                  ? "ძებნა ინსტრუქტორით, ელფოსტით ან მოსწავლის სახელით..."
                  : "ძებნა სახელით, ელფოსტით, ტელეფონით ან ინსტრუქტორით..."
              }
              className="h-full"
              aria-busy={isFetching}
            />
          </InputGroup>

          <Tabs value={filter} onValueChange={handleTabChange} className="w-full gap-0">
            <TabsList className="grid h-auto min-h-10 w-full grid-cols-2 gap-1 rounded-xl bg-surface-lowest/70 p-1 group-data-horizontal/tabs:h-auto! sm:grid-cols-4">
              {filterTabs.map((item) => (
                <TabsTrigger
                  key={item.value}
                  value={item.value}
                  className="h-9 cursor-pointer rounded-lg border-0 px-2 text-xs after:hidden sm:text-sm dark:data-active:border-transparent dark:data-active:bg-primary/15 data-active:bg-primary/15 data-active:text-primary data-active:shadow-none"
                >
                  <span className="whitespace-nowrap">{item.label}</span>
                  <span className="ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-white/10 bg-black/20 px-1 text-[10px] font-semibold tabular-nums text-muted-foreground">
                    {isLoading ? "—" : counts[item.value]}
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
        ) : total === 0 ? (
          <Empty className="rounded-2xl border border-dashed border-white/12 bg-surface-lowest/40 py-14">
            <EmptyHeader>
              <EmptyMedia
                variant="icon"
                className="size-14 rounded-2xl border border-primary/20 bg-primary/10 text-primary"
              >
                <UserRound className="size-6" />
              </EmptyMedia>
              <EmptyTitle className="text-lg font-bold tracking-tight">
                {counts.all === 0 && !debouncedQ && filter === "all"
                  ? "მოსწავლეები ჯერ არ არიან"
                  : "შედეგი ვერ მოიძებნა"}
              </EmptyTitle>
              <EmptyDescription className="max-w-sm">
                {counts.all === 0 && !debouncedQ && filter === "all"
                  ? "როცა ვინმე დარეგისტრირდება ან დაიწყებს რეგისტრაციას, აქ გამოჩნდება."
                  : "შეცვალე ძიება, დროის ფილტრი ან ტაბი."}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <div className="space-y-4">
            <div
              className={cn(
                "overflow-x-auto rounded-xl border border-white/8 transition-opacity",
                isFetching && !isLoading && "opacity-70",
              )}
            >
              {view === "instructors" ? (
                <InstructorRowsTable
                  instructors={pageInstructors}
                  sort={sort}
                  order={order}
                  onSort={handleSort}
                />
              ) : (
                <StudentRowsTable
                  students={pageStudents}
                  sort={sort}
                  order={order}
                  onSort={handleSort}
                />
              )}
            </div>
            <InvoicesPagination
              page={safePage}
              totalPages={totalPages}
              total={total}
              pageSize={pageSize}
              pageSizeOptions={[...ADMIN_STUDENTS_PAGE_SIZE_OPTIONS]}
              totalItemLabel={
                view === "instructors" ? "ინსტრუქტორი" : "მოსწავლე"
              }
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
            />
          </div>
        )}
      </ContentPanel>
    </PageFrame>
  );
}