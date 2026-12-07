export const PLATFORM_SERVICE_SLUGS = {
  FEATURED_PLACEMENT: 'featured_placement',
  PROFILE_BOOST: 'profile_boost',
} as const;

export type PlatformServiceSlug =
  (typeof PLATFORM_SERVICE_SLUGS)[keyof typeof PLATFORM_SERVICE_SLUGS];