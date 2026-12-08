-- CreateEnum
CREATE TYPE "PaymentOrderStatus" AS ENUM (
    'PENDING',
    'AWAITING_PAYMENT',
    'PAID',
    'FAILED',
    'CANCELLED',
    'EXPIRED'
);

-- CreateTable
CREATE TABLE "PaymentOrder" (
    "id" TEXT NOT NULL,
    "instructorId" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "amountGel" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'GEL',
    "status" "PaymentOrderStatus" NOT NULL DEFAULT 'PENDING',
    "bogOrderId" TEXT,
    "bogPaymentStatus" TEXT,
    "idempotencyKey" TEXT NOT NULL,
    "paidAt" TIMESTAMP(3),
    "fulfilledAt" TIMESTAMP(3),
    "entitlementId" TEXT,
    "failureReason" TEXT,
    "callbackPayload" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PaymentOrder_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PaymentOrder_idempotencyKey_key" ON "PaymentOrder"("idempotencyKey");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentOrder_bogOrderId_key" ON "PaymentOrder"("bogOrderId");

-- CreateIndex
CREATE INDEX "PaymentOrder_instructorId_createdAt_idx" ON "PaymentOrder"("instructorId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "PaymentOrder_status_idx" ON "PaymentOrder"("status");

-- AddForeignKey
ALTER TABLE "PaymentOrder" ADD CONSTRAINT "PaymentOrder_instructorId_fkey" FOREIGN KEY ("instructorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentOrder" ADD CONSTRAINT "PaymentOrder_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "PlatformService"("id") ON DELETE RESTRICT ON UPDATE CASCADE;