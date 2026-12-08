-- CreateEnum
CREATE TYPE "PaymentProvider" AS ENUM ('BOG', 'MOCK');

-- AlterTable
ALTER TABLE "PaymentOrder" ADD COLUMN "expiresAt" TIMESTAMP(3);
ALTER TABLE "PaymentOrder" ADD COLUMN "paymentProvider" "PaymentProvider" NOT NULL DEFAULT 'BOG';
ALTER TABLE "PaymentOrder" ADD COLUMN "mockCompletionSecret" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "PaymentOrder_mockCompletionSecret_key" ON "PaymentOrder"("mockCompletionSecret");

-- CreateIndex
CREATE INDEX "PaymentOrder_status_expiresAt_idx" ON "PaymentOrder"("status", "expiresAt");