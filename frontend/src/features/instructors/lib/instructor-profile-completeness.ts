import type { InstructorDirectoryItem } from "@/features/instructors/api/instructors";
import {
  INSTRUCTOR_PROFILE_ANCHORS,
  type InstructorProfileRouteBase,
  instructorProfileFieldHref,
} from "@/features/instructors/lib/instructor-profile-anchors";

export type ProfileCompletenessItem = {
  id: string;
  label: string;
  done: boolean;
  href?: string;
};

export function buildInstructorProfileCompleteness(
  items: ProfileCompletenessItem[],
) {
  const done = items.filter((item) => item.done).length;
  const total = items.length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  return { items, done, total, percent };
}

export function getInstructorProfileCompleteness(
  instructor: InstructorDirectoryItem,
  options?: {
    hasAvatar?: boolean;
    hasInstructorCode?: boolean;
    routeBase?: InstructorProfileRouteBase;
  },
) {
  const routeBase = options?.routeBase ?? "/profile";
  const href = (anchor: string, editOnly = false) =>
    instructorProfileFieldHref(routeBase, anchor, editOnly);

  const items: ProfileCompletenessItem[] = [
    {
      id: "avatar",
      label: "პროფილის ფოტო",
      done: Boolean(options?.hasAvatar ?? instructor.avatarUrl),
      href: href(INSTRUCTOR_PROFILE_ANCHORS.avatar, true),
    },
    {
      id: "bio",
      label: "ბიოგრაფია",
      done: Boolean(instructor.bio?.trim()),
      href: href(INSTRUCTOR_PROFILE_ANCHORS.bio),
    },
    {
      id: "city",
      label: "ქალაქი",
      done: Boolean(instructor.city?.trim()),
      href: href(INSTRUCTOR_PROFILE_ANCHORS.hero, true),
    },
    {
      id: "phone",
      label: "ტელეფონი",
      done: Boolean(instructor.phone?.trim()),
      href: href(INSTRUCTOR_PROFILE_ANCHORS.contact),
    },
    {
      id: "categories",
      label: "კატეგორიები",
      done: instructor.instructorCategories.length > 0,
      href: href(INSTRUCTOR_PROFILE_ANCHORS.hero, true),
    },
    {
      id: "rate",
      label: "ფიქსირებული ტარიფი",
      done: instructor.hourlyRate != null,
      href: href(INSTRUCTOR_PROFILE_ANCHORS.rate, true),
    },
    {
      id: "fleet",
      label: "სასწავლო ავტომობილი",
      done: (instructor.vehicles?.length ?? 0) > 0,
      href: href(INSTRUCTOR_PROFILE_ANCHORS.fleet, true),
    },
    {
      id: "steps",
      label: "სწავლების ეტაპები",
      done: (instructor.trainingSteps?.length ?? 0) > 0,
      href: href(INSTRUCTOR_PROFILE_ANCHORS.steps, true),
    },
    {
      id: "certificates",
      label: "სერტიფიკატი",
      done: (instructor.certificates?.length ?? 0) > 0,
      href: href(INSTRUCTOR_PROFILE_ANCHORS.certificates, true),
    },
    {
      id: "code",
      label: "ინსტრუქტორის კოდი",
      done: Boolean(options?.hasInstructorCode ?? instructor.instructorCode),
      href: href(INSTRUCTOR_PROFILE_ANCHORS.code),
    },
  ];

  return buildInstructorProfileCompleteness(items);
}
