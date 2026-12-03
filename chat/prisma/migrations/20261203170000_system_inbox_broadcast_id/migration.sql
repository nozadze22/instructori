-- AlterTable
ALTER TABLE "SystemInboxMessage" ADD COLUMN "broadcastId" TEXT;

-- CreateIndex
CREATE INDEX "SystemInboxMessage_broadcastId_idx" ON "SystemInboxMessage"("broadcastId");