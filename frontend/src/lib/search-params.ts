import {
  createSearchParamsCache,
  parseAsBoolean,
  parseAsInteger,
  parseAsString,
  parseAsStringEnum,
} from "nuqs/server";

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
};

/** Server Components: parse searchParams once per request */
export const searchParamsCache = createSearchParamsCache({
  q: searchParams.q,
  page: searchParams.page,
  perPage: searchParams.perPage,
  sort: searchParams.sort,
});
