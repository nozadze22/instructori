-- Immutable purchase snapshot (nullable for orders created before this migration).
ALTER TABLE "PaymentOrder" ADD COLUMN "purchasedServiceName" TEXT;
ALTER TABLE "PaymentOrder" ADD COLUMN "purchasedServiceSlug" TEXT;
ALTER TABLE "PaymentOrder" ADD COLUMN "purchasedPriceGel" INTEGER;
ALTER TABLE "PaymentOrder" ADD COLUMN "purchasedDurationDays" INTEGER;

-- Entitlement copy of purchase metadata for paid grants (nullable for admin grants).
ALTER TABLE "InstructorServiceEntitlement" ADD COLUMN "purchasedServiceName" TEXT;
ALTER TABLE "InstructorServiceEntitlement" ADD COLUMN "purchasedServiceSlug" TEXT;
ALTER TABLE "InstructorServiceEntitlement" ADD COLUMN "purchasedDurationDays" INTEGER;