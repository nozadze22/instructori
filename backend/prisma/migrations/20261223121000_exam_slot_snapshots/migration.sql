-- CreateTable
CREATE TABLE "ExamBookingCenter" (
    "id" TEXT NOT NULL,
    "saCenterId" INTEGER NOT NULL,
    "nameKa" TEXT NOT NULL,
    "examRegionId" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExamBookingCenter_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ExamSlotSnapshot" (
    "id" TEXT NOT NULL,
    "centerId" TEXT NOT NULL,
    "categoryCode" INTEGER NOT NULL,
    "isFirstAttempt" BOOLEAN NOT NULL,
    "examDate" DATE NOT NULL,
    "timeFrameId" INTEGER NOT NULL,
    "timeLabel" TEXT NOT NULL,
    "priceGel" INTEGER,
    "fetchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExamSlotSnapshot_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ExamSlotWatch" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "centerId" TEXT NOT NULL,
    "categoryCode" INTEGER NOT NULL,
    "isFirstAttempt" BOOLEAN,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExamSlotWatch_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ExamSlotSyncState" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "lastStartedAt" TIMESTAMP(3),
    "lastFinishedAt" TIMESTAMP(3),
    "lastSuccessAt" TIMESTAMP(3),
    "lastError" TEXT,
    "baselineReady" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExamSlotSyncState_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ExamBookingCenter_saCenterId_key" ON "ExamBookingCenter"("saCenterId");
CREATE UNIQUE INDEX "ExamSlotSnapshot_centerId_categoryCode_isFirstAttempt_timeFrameId_key" ON "ExamSlotSnapshot"("centerId", "categoryCode", "isFirstAttempt", "timeFrameId");
CREATE INDEX "ExamSlotSnapshot_centerId_categoryCode_examDate_idx" ON "ExamSlotSnapshot"("centerId", "categoryCode", "examDate");
CREATE INDEX "ExamSlotSnapshot_fetchedAt_idx" ON "ExamSlotSnapshot"("fetchedAt");
CREATE UNIQUE INDEX "ExamSlotWatch_userId_centerId_categoryCode_key" ON "ExamSlotWatch"("userId", "centerId", "categoryCode");
CREATE INDEX "ExamSlotWatch_centerId_categoryCode_idx" ON "ExamSlotWatch"("centerId", "categoryCode");

ALTER TABLE "ExamBookingCenter" ADD CONSTRAINT "ExamBookingCenter_examRegionId_fkey" FOREIGN KEY ("examRegionId") REFERENCES "ExamRegion"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ExamSlotSnapshot" ADD CONSTRAINT "ExamSlotSnapshot_centerId_fkey" FOREIGN KEY ("centerId") REFERENCES "ExamBookingCenter"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ExamSlotWatch" ADD CONSTRAINT "ExamSlotWatch_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ExamSlotWatch" ADD CONSTRAINT "ExamSlotWatch_centerId_fkey" FOREIGN KEY ("centerId") REFERENCES "ExamBookingCenter"("id") ON DELETE CASCADE ON UPDATE CASCADE;
