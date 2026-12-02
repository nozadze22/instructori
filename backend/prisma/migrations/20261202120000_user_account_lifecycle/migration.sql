-- AlterTable
ALTER TABLE "User" ADD COLUMN     "isDeactivated" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "deactivatedAt" TIMESTAMP(3),
ADD COLUMN     "deletedAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "User_isDeactivated_idx" ON "User"("isDeactivated");

-- CreateIndex
CREATE INDEX "User_deletedAt_idx" ON "User"("deletedAt");