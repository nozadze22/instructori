export const INSTRUCTOR_PROFILE_ANCHORS = {
  avatar: "profile-avatar",
  bio: "profile-bio",
  hero: "profile-hero",
  contact: "profile-contact",
  rate: "profile-rate",
  fleet: "profile-fleet",
  steps: "profile-training-steps",
  certificates: "profile-certificates",
  code: "profile-instructor-code",
} as const;

export type InstructorProfileRouteBase = "/profile" | "/profile/edit";

const EDIT_BASE: InstructorProfileRouteBase = "/profile/edit";

export function instructorProfileFieldHref(
  routeBase: InstructorProfileRouteBase,
  anchor: string,
  editOnly = false,
): string {
  const base =
    editOnly && routeBase !== EDIT_BASE ? EDIT_BASE : routeBase;
  if (anchor === INSTRUCTOR_PROFILE_ANCHORS.rate && base === EDIT_BASE) {
    return `${base}?profileEdit=rate#${anchor}`;
  }
  return `${base}#${anchor}`;
}