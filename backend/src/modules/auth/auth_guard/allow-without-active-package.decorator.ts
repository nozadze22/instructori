import { SetMetadata } from '@nestjs/common';

export const ALLOW_WITHOUT_ACTIVE_PACKAGE_KEY =
  'allowWithoutActivePackage' as const;

/** Instructor routes that stay open when the paid package period has expired. */
export const AllowWithoutActivePackage = () =>
  SetMetadata(ALLOW_WITHOUT_ACTIVE_PACKAGE_KEY, true);