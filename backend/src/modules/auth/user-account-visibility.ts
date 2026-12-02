import type { Prisma } from '@prisma/client';

/** Active instructor visible in catalog, search, featured lists, and public profiles. */
export function publicInstructorWhere(
  extra?: Prisma.UserWhereInput,
): Prisma.UserWhereInput {
  return {
    role: 'INSTRUCTOR',
    accessStatus: 'ACTIVE',
    isDeactivated: false,
    deletedAt: null,
    ...extra,
  };
}

/** Eligible to authenticate (login / refresh). */
export function authenticatableUserWhere(
  extra?: Prisma.UserWhereInput,
): Prisma.UserWhereInput {
  return {
    deletedAt: null,
    ...extra,
  };
}