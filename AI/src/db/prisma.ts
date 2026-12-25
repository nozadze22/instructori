import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";
import { resolveDatabaseUrl, type WorkerEnv } from "../env.js";

export type PrismaHandle = {
  client: PrismaClient;
  disconnect: () => Promise<void>;
};

/**
 * Create a request-scoped Prisma client for Cloudflare Workers.
 * Do not cache clients across requests (TCP / pooling constraints).
 */
export function createPrismaClient(env: WorkerEnv): PrismaHandle {
  const connectionString = resolveDatabaseUrl(env);
  if (!connectionString) {
    throw new Error(
      "Database not configured: set HYPERDRIVE binding or DATABASE_URL",
    );
  }

  const adapter = new PrismaPg({ connectionString, maxUses: 1 });
  const client = new PrismaClient({ adapter });

  return {
    client,
    disconnect: () => client.$disconnect(),
  };
}