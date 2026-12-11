-- CreateEnum
CREATE TYPE "PaymentOrderKind" AS ENUM ('INITIAL', 'RENEWAL');

-- CreateEnum
CREATE TYPE "InstructorSubscriptionStatus" AS ENUM ('ACTIVE', 'CANCELLED', 'PAST_DUE');

-- AlterTable PaymentOrder
ALTER TABLE "PaymentOrder" ADD COLUMN "kind" "PaymentOrderKind" NOT NULL DEFAULT 'INITIAL';
ALTER TABLE "PaymentOrder" ADD COLUMN "saveCardForSubscription" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "PaymentOrder" ADD COLUMN "subscriptionId" TEXT;

-- CreateTable
CREATE TABLE "InstructorPaymentMethod" (
    "id" TEXT NOT NULL,
    "instructorId" TEXT NOT NULL,
    "provider" "PaymentProvider" NOT NULL DEFAULT 'BOG',
    "bogParentOrderId" TEXT,
    "last4" TEXT,
    "brand" TEXT,
    "isDefault" BOOLEAN NOT NULL DEFAULT true,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InstructorPaymentMethod_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InstructorSubscription" (
    "id" TEXT NOT NULL,
    "instructorId" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "status" "InstructorSubscriptionStatus" NOT NULL DEFAULT 'ACTIVE',
    "renewPriceGel" INTEGER NOT NULL,
    "currentPeriodEnd" TIMESTAMP(3),
    "nextChargeAt" TIMESTAMP(3),
    "paymentMethodId" TEXT,
    "bogParentOrderId" TEXT,
    "cancelAtPeriodEnd" BOOLEAN NOT NULL DEFAULT false,
    "cancelledAt" TIMESTAMP(3),
    "lastChargeAttemptAt" TIMESTAMP(3),
    "lastChargeError" TEXT,
    "consecutiveFailures" INTEGER NOT NULL DEFAULT 0,
    "reminderSentForChargeAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InstructorSubscription_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "InstructorPaymentMethod_bogParentOrderId_key" ON "InstructorPaymentMethod"("bogParentOrderId");
CREATE INDEX "InstructorPaymentMethod_instructorId_revokedAt_idx" ON "InstructorPaymentMethod"("instructorId", "revokedAt");
CREATE INDEX "InstructorSubscription_status_nextChargeAt_idx" ON "InstructorSubscription"("status", "nextChargeAt");
CREATE INDEX "InstructorSubscription_instructorId_serviceId_idx" ON "InstructorSubscription"("instructorId", "serviceId");
CREATE INDEX "InstructorSubscription_instructorId_status_idx" ON "InstructorSubscription"("instructorId", "status");
CREATE INDEX "PaymentOrder_subscriptionId_idx" ON "PaymentOrder"("subscriptionId");

-- AddForeignKey
ALTER TABLE "InstructorPaymentMethod" ADD CONSTRAINT "InstructorPaymentMethod_instructorId_fkey" FOREIGN KEY ("instructorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "InstructorSubscription" ADD CONSTRAINT "InstructorSubscription_instructorId_fkey" FOREIGN KEY ("instructorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "InstructorSubscription" ADD CONSTRAINT "InstructorSubscription_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "PlatformService"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "InstructorSubscription" ADD CONSTRAINT "InstructorSubscription_paymentMethodId_fkey" FOREIGN KEY ("paymentMethodId") REFERENCES "InstructorPaymentMethod"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "PaymentOrder" ADD CONSTRAINT "PaymentOrder_subscriptionId_fkey" FOREIGN KEY ("subscriptionId") REFERENCES "InstructorSubscription"("id") ON DELETE SET NULL ON UPDATE CASCADE;