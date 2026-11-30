-- Per-locale route content (default ka in title / voiceText columns).
ALTER TABLE "Route" ADD COLUMN IF NOT EXISTS "i18n" JSONB NOT NULL DEFAULT '{}';
ALTER TABLE "RouteStep" ADD COLUMN IF NOT EXISTS "i18n" JSONB NOT NULL DEFAULT '{}';