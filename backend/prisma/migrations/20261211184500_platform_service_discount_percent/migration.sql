-- Replace absolute sale price with percent-off discount (e.g. 50 → half price).
ALTER TABLE "PlatformService" ADD COLUMN "discountPercent" INTEGER;
ALTER TABLE "PlatformService" DROP COLUMN IF EXISTS "salePriceGel";
