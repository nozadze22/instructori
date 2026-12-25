import { createPrismaClient } from "../../db/prisma.js";
import type { AgentExecutionContext } from "../../core/types/execution-context.js";
import { GatewayError } from "../../gateway/errors/gateway-errors.js";
import type { WorkerEnv } from "../../env.js";

export async function assertConversationOwnership(
  env: WorkerEnv,
  execution: AgentExecutionContext,
  sessionId: string,
): Promise<void> {
  const { client, disconnect } = createPrismaClient(env);
  try {
    const row = await client.conversation.findUnique({
      where: {
        sessionId_agentId: {
          sessionId,
          agentId: execution.agentId,
        },
      },
      select: { userId: true },
    });
    if (row && row.userId !== execution.userId) {
      throw new GatewayError("FORBIDDEN", "Conversation access denied", {
        status: 403,
      });
    }
  } finally {
    await disconnect();
  }
}