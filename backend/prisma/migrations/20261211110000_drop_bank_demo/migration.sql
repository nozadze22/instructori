-- Drop admin-granted visual bank demo checkout (replaced by env-gated MOCK provider for dev).

DROP TABLE IF EXISTS "BankDemoAccessAuditLog";
DROP TABLE IF EXISTS "BankDemoCheckoutSession";
DROP TYPE IF EXISTS "BankDemoSessionStatus";

DROP INDEX IF EXISTS "User_bankDemoAccessEnabled_idx";
ALTER TABLE "User" DROP COLUMN IF EXISTS "bankDemoAccessEnabled";
