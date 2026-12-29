import {
  createSearchParamsCache,
  parseAsBoolean,
  parseAsInteger,
  parseAsString,
  parseAsStringEnum,
} from "nuqs/server";

import {
  AI_KNOWLEDGE_CATEGORY_VALUES,
  AI_KNOWLEDGE_FORMAT_VALUES,
} from "@/features/admin-ai-knowledge/lib/knowledge-categories";
import { INSTRUCTOR_SUPPORT_CATEGORIES } from "@/features/support/api/support";

/** Shared URL parsers — use with useQueryState / useQueryStates */
export const searchParams = {
  q: parseAsString.withDefault(""),
  page: parseAsInteger.withDefault(1),
  perPage: parseAsInteger.withDefault(10),
  sort: parseAsStringEnum(["asc", "desc"] as const).withDefault("desc"),
  modal: parseAsBoolean.withDefault(false),
  studentModal: parseAsBoolean.withDefault(false),
  studentQ: parseAsString.withDefault(""),
  city: parseAsString.withDefault(""),
  examSlotCity: parseAsString,
  examSlotCategory: parseAsInteger.withDefault(3),
  examSlotFirst: parseAsBoolean.withDefault(false),
  examSlotKind: parseAsStringEnum(["all", "scheduled", "unscheduled"] as const).withDefault(
    "all",
  ),
  mode: parseAsStringEnum(["waypoints", "command"] as const).withDefault(
    "waypoints",
  ),
  action: parseAsStringEnum([
    "TURN_LEFT",
    "TURN_RIGHT",
    "STOP",
    "PARKING",
    "REVERSE",
    "U_TURN",
    "CUSTOM",
  ] as const).withDefault("TURN_RIGHT"),
  routeTab: parseAsStringEnum(["all", "mine", "system", "saved"] as const).withDefault(
    "all",
  ),
  adminRouteTab: parseAsStringEnum(["all", "mine", "system", "saved"] as const).withDefault(
    "system",
  ),
  install: parseAsStringEnum(["select", "android", "ios"] as const),
  notesStudentSort: parseAsStringEnum([
    "recent",
    "most-notes",
    "name-asc",
    "name-desc",
  ] as const).withDefault("recent"),
  notesEntrySort: parseAsStringEnum(["newest", "oldest"] as const).withDefault(
    "newest",
  ),
  notificationsFilter: parseAsStringEnum(["all", "unread"] as const).withDefault(
    "all",
  ),
  instructorSort: parseAsStringEnum([
    "rating",
    "newest",
    "oldest",
  ] as const).withDefault("rating"),
  profileEdit: parseAsStringEnum(["hero", "rate"] as const),
  adminStudentsQ: parseAsString.withDefault(""),
  adminStudentsFilter: parseAsStringEnum([
    "all",
    "CONFIRMED",
    "PENDING_EMAIL",
    "instructors",
  ] as const).withDefault("all"),
  adminStudentsSort: parseAsStringEnum([
    "createdAt",
    "fullName",
    "email",
    "instructor",
    "studentCount",
  ] as const).withDefault("createdAt"),
  adminStudentsOrder: parseAsStringEnum(["asc", "desc"] as const).withDefault(
    "desc",
  ),
  adminStudentsPeriod: parseAsStringEnum([
    "all",
    "7d",
    "30d",
    "older",
  ] as const).withDefault("all"),
  adminStudentsPage: parseAsInteger.withDefault(1),
  adminStudentsPerPage: parseAsInteger.withDefault(10),
  invQ: parseAsString.withDefault(""),
  invInstructor: parseAsString.withDefault(""),
  invPeriod: parseAsStringEnum(["all", "7d", "30d", "older"] as const).withDefault(
    "all",
  ),
  invAmountMin: parseAsString.withDefault(""),
  invAmountMax: parseAsString.withDefault(""),
  invSort: parseAsStringEnum(["paidAt", "amountGel"] as const).withDefault(
    "paidAt",
  ),
  invOrder: parseAsStringEnum(["asc", "desc"] as const).withDefault("desc"),
  invPage: parseAsInteger.withDefault(1),
  invPerPage: parseAsInteger.withDefault(6),
  myPackageTab: parseAsStringEnum(["current", "history"] as const).withDefault(
    "current",
  ),
  /** Admin /users — open „უფასო პაკეტი“ modal for instructor id */
  adminGrantUser: parseAsString.withDefault(""),
  /** Admin /users — status filter tab */
  adminUsersTab: parseAsStringEnum([
    "all",
    "ACTIVE",
    "PENDING",
    "BLOCKED",
    "DELETED",
  ] as const).withDefault("all"),
  /** Admin /users — name/email search */
  adminUsersQ: parseAsString.withDefault(""),
  adminUsersPage: parseAsInteger.withDefault(1),
  /** /support — topic chip + deep links */
  supportCategory: parseAsStringEnum(
    [...INSTRUCTOR_SUPPORT_CATEGORIES] as [
      (typeof INSTRUCTOR_SUPPORT_CATEGORIES)[number],
      ...(typeof INSTRUCTOR_SUPPORT_CATEGORIES)[number][],
    ],
  ).withDefault("other"),
  supportRef: parseAsString.withDefault(""),
  /** Admin AI knowledge list — search + category filter */
  adminAiKnowledgeQ: parseAsString.withDefault(""),
  /** List filter — URL key `cat` */
  adminAiKnowledgeListCat: parseAsStringEnum([
    "all",
    ...AI_KNOWLEDGE_CATEGORY_VALUES,
  ] as const).withDefault("all"),
  /** Admin AI knowledge /new — form state in URL */
  adminAiKnowledgeDocCat: parseAsStringEnum([
    ...AI_KNOWLEDGE_CATEGORY_VALUES,
  ] as const).withDefault("RULES"),
  adminAiKnowledgeDocFormat: parseAsStringEnum([
    ...AI_KNOWLEDGE_FORMAT_VALUES,
  ] as const).withDefault("TEXT"),
  adminAiKnowledgeInput: parseAsStringEnum(["paste", "file"] as const).withDefault(
    "paste",
  ),
};

/** Server Components: parse searchParams once per request */
export const searchParamsCache = createSearchParamsCache({
  q: searchParams.q,
  page: searchParams.page,
  perPage: searchParams.perPage,
  sort: searchParams.sort,
});
