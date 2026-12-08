-- AlterTable
ALTER TABLE "User" ADD COLUMN "bankDemoAccessEnabled" BOOLEAN NOT NULL DEFAULT false;

-- CreateEnum
CREATE TYPE "BankDemoSessionStatus" AS ENUM ('OPEN', 'DEMO_SUCCESS', 'DEMO_FAILURE', 'EXPIRED');

-- CreateTable
CREATE TABLE "BankDemoCheckoutSession" (
    "id" TEXT NOT NULL,
    "instructorId" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "serviceName" TEXT NOT NULL,
    "serviceSlug" TEXT NOT NULL,
    "priceGel" INTEGER NOT NULL,
    "durationDays" INTEGER,
    "status" "BankDemoSessionStatus" NOT NULL DEFAULT 'OPEN',
    "completionSecret" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BankDemoCheckoutSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BankDemoAccessAuditLog" (
    "id" TEXT NOT NULL,
    "adminUserId" TEXT NOT NULL,
    "instructorId" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BankDemoAccessAuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BankDemoCheckoutSession_completionSecret_key" ON "BankDemoCheckoutSession"("completionSecret");

-- CreateIndex
CREATE INDEX "BankDemoCheckoutSession_instructorId_createdAt_idx" ON "BankDemoCheckoutSession"("instructorId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "BankDemoCheckoutSession_instructorId_status_idx" ON "BankDemoCheckoutSession"("instructorId", "status");

-- CreateIndex
CREATE INDEX "BankDemoAccessAuditLog_instructorId_createdAt_idx" ON "BankDemoAccessAuditLog"("instructorId", "createdAt" DESC);

-- AddForeignKey
ALTER TABLE "BankDemoCheckoutSession" ADD CONSTRAINT "BankDemoCheckoutSession_instructorId_fkey" FOREIGN KEY ("instructorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BankDemoCheckoutSession" ADD CONSTRAINT "BankDemoCheckoutSession_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "PlatformService"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BankDemoAccessAuditLog" ADD CONSTRAINT "BankDemoAccessAuditLog_adminUserId_fkey" FOREIGN KEY ("adminUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BankDemoAccessAuditLog" ADD CONSTRAINT "BankDemoAccessAuditLog_instructorId_fkey" FOREIGN KEY ("instructorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;