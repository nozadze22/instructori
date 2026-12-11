ALTER TABLE "PaymentOrder" ADD COLUMN "invoiceNumber" TEXT;

UPDATE "PaymentOrder"
SET "invoiceNumber" =
  'INV-' || to_char(COALESCE("paidAt", "createdAt") AT TIME ZONE 'UTC', 'YYYY') || '-' ||
  upper(substr(replace("id"::text, '-', ''), 1, 8))
WHERE "status" = 'PAID' AND "invoiceNumber" IS NULL;

CREATE UNIQUE INDEX "PaymentOrder_invoiceNumber_key" ON "PaymentOrder"("invoiceNumber");
