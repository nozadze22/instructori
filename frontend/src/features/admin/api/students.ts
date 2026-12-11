import { apiRequest } from "@/lib/api";
import type { AccessStatus } from "@/features/auth/login/api/login";

export type AdminStudentLinkedInstructor = {
  id: string;
  fullName: string;
  email: string;
};

export type AdminStudentRow = {
  id: string;
  kind: "CONFIRMED" | "PENDING_EMAIL";
  email: string;
  fullName: string;
  phone: string | null;
  accessStatus: AccessStatus | null;
  isDeactivated: boolean;
  deletedAt: string | null;
  createdAt: string;
  emailVerificationExpiresAt?: string;
  linkedInstructor: AdminStudentLinkedInstructor | null;
};

export type AdminInstructorWithStudentsRow = {
  id: string;
  fullName: string;
  email: string;
  accessStatus: AccessStatus;
  studentCount: number;
  lastStudentRegisteredAt: string | null;
  createdAt: string;
};

export const ADMIN_STUDENT_FILTERS = [
  "all",
  "CONFIRMED",
  "PENDING_EMAIL",
  "instructors",
] as const;

export type AdminStudentFilter = (typeof ADMIN_STUDENT_FILTERS)[number];

export const ADMIN_STUDENT_SORTS = [
  "createdAt",
  "fullName",
  "email",
  "instructor",
  "studentCount",
] as const;

export type AdminStudentSort = (typeof ADMIN_STUDENT_SORTS)[number];

export type AdminStudentOrder = "asc" | "desc";

export const ADMIN_STUDENT_PERIODS = ["all", "7d", "30d", "older"] as const;

export type AdminStudentPeriod = (typeof ADMIN_STUDENT_PERIODS)[number];

export type ListStudentsParams = {
  q?: string;
  filter?: AdminStudentFilter;
  sort?: AdminStudentSort;
  order?: AdminStudentOrder;
  period?: AdminStudentPeriod;
};

export type AdminStudentCounts = {
  all: number;
  CONFIRMED: number;
  PENDING_EMAIL: number;
  instructors: number;
};

export type AdminStudentAnalytics = {
  registeredLast7Days: number;
  registeredLast30Days: number;
  registeredOlderThan30Days: number;
};

export type ListStudentsResponse = {
  view: "students" | "instructors";
  students: AdminStudentRow[];
  instructors: AdminInstructorWithStudentsRow[];
  counts: AdminStudentCounts;
  analytics: AdminStudentAnalytics;
};

export async function listStudents(
  params: ListStudentsParams = {},
): Promise<ListStudentsResponse> {
  const search = new URLSearchParams();
  const q = params.q?.trim();
  if (q) search.set("q", q);
  if (params.filter && params.filter !== "all") {
    search.set("filter", params.filter);
  }
  if (params.sort && params.sort !== "createdAt") {
    search.set("sort", params.sort);
  }
  if (params.order && params.order !== "desc") {
    search.set("order", params.order);
  }
  if (params.period && params.period !== "all") {
    search.set("period", params.period);
  }
  const suffix = search.toString();
  return apiRequest<ListStudentsResponse>(
    `/admin/students${suffix ? `?${suffix}` : ""}`,
    { method: "GET" },
  );
}

function csvCell(value: string) {
  return `"${value.replace(/"/g, '""')}"`;
}

export function downloadAdminStudentsExport(data: ListStudentsResponse) {
  const lines: string[] = [];
  const stamp = new Date().toISOString().slice(0, 10);

  if (data.view === "instructors") {
    lines.push(
      ["ინსტრუქტორი", "ელფოსტა", "მოსწავლეები", "ბოლო მოსწავლე", "სტატუსი"].join(
        ",",
      ),
    );
    for (const row of data.instructors) {
      lines.push(
        [
          csvCell(row.fullName),
          csvCell(row.email),
          String(row.studentCount),
          csvCell(row.lastStudentRegisteredAt ?? ""),
          csvCell(row.accessStatus),
        ].join(","),
      );
    }
  } else {
    lines.push(
      [
        "მოსწავლე",
        "ელფოსტა",
        "ტელეფონი",
        "ინსტრუქტორი",
        "ინსტრ. ელფოსტა",
        "რეგისტრაცია",
        "თარიღი",
      ].join(","),
    );
    for (const row of data.students) {
      lines.push(
        [
          csvCell(row.fullName),
          csvCell(row.email),
          csvCell(row.phone ?? ""),
          csvCell(row.linkedInstructor?.fullName ?? ""),
          csvCell(row.linkedInstructor?.email ?? ""),
          csvCell(row.kind),
          csvCell(row.createdAt),
        ].join(","),
      );
    }
  }

  const blob = new Blob([`\uFEFF${lines.join("\n")}`], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download =
    data.view === "instructors"
      ? `instructors-with-students-${stamp}.csv`
      : `students-${stamp}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}