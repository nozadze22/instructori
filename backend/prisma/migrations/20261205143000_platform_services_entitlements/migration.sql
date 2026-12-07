-- CreateEnum
CREATE TYPE "ServiceEntitlementSource" AS ENUM ('ADMIN_GRANT', 'PAYMENT');

-- CreateTable
CREATE TABLE "PlatformService" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "priceGel" INTEGER NOT NULL,
    "durationDays" INTEGER,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlatformService_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InstructorServiceEntitlement" (
    "id" TEXT NOT NULL,
    "instructorId" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "isFree" BOOLEAN NOT NULL DEFAULT false,
    "customPriceGel" INTEGER,
    "startsAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3),
    "reason" TEXT,
    "grantedById" TEXT,
    "revokedAt" TIMESTAMP(3),
    "source" "ServiceEntitlementSource" NOT NULL DEFAULT 'ADMIN_GRANT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InstructorServiceEntitlement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PlatformService_slug_key" ON "PlatformService"("slug");

-- CreateIndex
CREATE INDEX "PlatformService_isActive_sortOrder_idx" ON "PlatformService"("isActive", "sortOrder");

-- CreateIndex
CREATE INDEX "InstructorServiceEntitlement_instructorId_serviceId_idx" ON "InstructorServiceEntitlement"("instructorId", "serviceId");

-- CreateIndex
CREATE INDEX "InstructorServiceEntitlement_instructorId_revokedAt_expires_idx" ON "InstructorServiceEntitlement"("instructorId", "revokedAt", "expiresAt");

-- CreateIndex
CREATE INDEX "InstructorServiceEntitlement_serviceId_idx" ON "InstructorServiceEntitlement"("serviceId");

-- AddForeignKey
ALTER TABLE "InstructorServiceEntitlement" ADD CONSTRAINT "InstructorServiceEntitlement_instructorId_fkey" FOREIGN KEY ("instructorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InstructorServiceEntitlement" ADD CONSTRAINT "InstructorServiceEntitlement_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "PlatformService"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InstructorServiceEntitlement" ADD CONSTRAINT "InstructorServiceEntitlement_grantedById_fkey" FOREIGN KEY ("grantedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Seed catalog (edit prices in admin later)
INSERT INTO "PlatformService" ("id", "slug", "name", "description", "priceGel", "durationDays", "isActive", "sortOrder", "updatedAt")
VALUES
  (
    'a1000000-0000-4000-8000-000000000001',
    'featured_placement',
    'მთავარ გვერდზე გამოჩენა',
    'ინსტრუქტორი ჩნდება მთავარ გვერდის featured სიაში მოქმედი პერიოდის განმავლობაში.',
    100,
    30,
    true,
    10,
    CURRENT_TIMESTAMP
  ),
  (
    'a1000000-0000-4000-8000-000000000002',
    'profile_boost',
    'პროფილის გაძლიერება',
    'დამატებითი ხილვადობა კატალოგში (მომავალი ფუნქციები).',
    50,
    30,
    false,
    20,
    CURRENT_TIMESTAMP
  );