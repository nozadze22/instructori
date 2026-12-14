-- CreateEnum
CREATE TYPE "TicketCategory" AS ENUM ('THEORY', 'PRACTICE_QUIZ');

-- AlterTable
ALTER TABLE "Ticket" ADD COLUMN "category" "TicketCategory" NOT NULL DEFAULT 'THEORY';

-- მიგრირებული პრაქტიკული ქვიზი (ბილეთი №1) — მხოლოდ სარჩევზე, არა თეორიის კატალოგში
UPDATE "Ticket" SET "category" = 'PRACTICE_QUIZ' WHERE "number" = 1;

CREATE INDEX "Ticket_category_status_idx" ON "Ticket"("category", "status");