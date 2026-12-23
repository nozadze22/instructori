-- Slot inventory moved to license-service. Watches stay on the main API.
ALTER TABLE "ExamSlotWatch" DROP CONSTRAINT IF EXISTS "ExamSlotWatch_centerId_fkey";
DROP TABLE IF EXISTS "ExamSlotSnapshot";
DROP TABLE IF EXISTS "ExamSlotSyncState";
DROP TABLE IF EXISTS "ExamBookingCenter";
