-- CreateTable
CREATE TABLE "SystemMessageBroadcast" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "audience" TEXT NOT NULL,
    "adminUserId" TEXT NOT NULL,
    "recipientCount" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SystemMessageBroadcast_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SystemMessageBroadcast_createdAt_idx" ON "SystemMessageBroadcast"("createdAt" DESC);

-- CreateIndex
CREATE INDEX "SystemMessageBroadcast_adminUserId_idx" ON "SystemMessageBroadcast"("adminUserId");

-- AddForeignKey
ALTER TABLE "SystemMessageBroadcast" ADD CONSTRAINT "SystemMessageBroadcast_adminUserId_fkey" FOREIGN KEY ("adminUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;