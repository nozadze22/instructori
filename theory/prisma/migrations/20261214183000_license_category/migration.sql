-- CreateEnum
CREATE TYPE "LicenseCategory" AS ENUM ('AM', 'A', 'B', 'C', 'C1', 'D', 'D1', 'T', 'TRAM', 'MIL');

-- AlterTable Ticket
ALTER TABLE "Ticket" ADD COLUMN "licenseCategory" "LicenseCategory" NOT NULL DEFAULT 'B';

-- Drop old unique on number only
DROP INDEX IF EXISTS "Ticket_number_key";

-- Composite uniqueness: same ticket number allowed across license / content categories
CREATE UNIQUE INDEX "Ticket_licenseCategory_category_number_key"
  ON "Ticket"("licenseCategory", "category", "number");

CREATE INDEX "Ticket_licenseCategory_category_status_idx"
  ON "Ticket"("licenseCategory", "category", "status");

-- AlterTable Question
ALTER TABLE "Question" ADD COLUMN "sourceId" TEXT;

CREATE INDEX "Question_sourceId_idx" ON "Question"("sourceId");

-- AlterTable ExamAttempt
ALTER TABLE "ExamAttempt" ADD COLUMN "licenseCategory" "LicenseCategory" NOT NULL DEFAULT 'B';

CREATE INDEX "ExamAttempt_userId_licenseCategory_status_idx"
  ON "ExamAttempt"("userId", "licenseCategory", "status");
