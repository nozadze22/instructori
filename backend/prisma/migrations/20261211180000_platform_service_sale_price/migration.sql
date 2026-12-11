-- Optional promotional price (GEL). When set below priceGel, checkout uses this.
ALTER TABLE "PlatformService" ADD COLUMN "salePriceGel" INTEGER;
