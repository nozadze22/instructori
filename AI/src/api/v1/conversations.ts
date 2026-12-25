import { z } from "zod";
import { createPrismaClient } from "../../db/prisma.js";
import { createRequestGateway } from "../../gateway/create-request-gateway.js";
import { GatewayError } from "../../gateway/errors/gateway-errors.js";
import type { WorkerEnv } from "../../env.js";
import { logEvent } from "../../observability/logger.js";

const createConversationSchema = z.object({
  sessionId: z.string().min(8).max(128).optional(),
  locale: z.string().min(2).max(16).optional(),
});

export async function handleListConversations(
  request: Request,
  env: WorkerEnv,
  agentId: string,
): Promise<Response> {
  const gateway = await createRequestGateway({ request, agentId, env });
  const { client, disconnect } = createPrismaClient(env);
  try {
    const rows = await client.conversation.findMany({
      where: {
        userId: gateway.execution.userId,
        agentId,
      },
      orderBy: { updatedAt: "desc" },
      take: 50,
      select: {
        id: true,
        sessionId: true,
        agentId: true,
        locale: true,
        lastMessageAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    logEvent("info", "conversations.list", {
      userId: gateway.execution.userId,
      count: rows.length,
    });
    return Response.json({ conversations: rows });
  } finally {
    await disconnect();
  }
}

export async function handleCreateConversation(
  request: Request,
  env: WorkerEnv,
  agentId: string,
): Promise<Response> {
  const gateway = await createRequestGateway({ request, agentId, env });
  const json: unknown = await request.json();
  const body = createConversationSchema.parse(json);
  const sessionId = body.sessionId ?? crypto.randomUUID();

  const { client, disconnect } = createPrismaClient(env);
  try {
    const row = await client.conversation.upsert({
      where: {
        sessionId_agentId: { sessionId, agentId },
      },
      create: {
        agentId,
        userId: gateway.execution.userId,
        sessionId,
        locale: body.locale ?? gateway.execution.locale,
        lastMessageAt: new Date(),
      },
      update: {
        locale: body.locale ?? gateway.execution.locale,
        lastMessageAt: new Date(),
      },
      select: {
        id: true,
        sessionId: true,
        agentId: true,
        locale: true,
        createdAt: true,
      },
    });

    logEvent("info", "conversations.create", {
      userId: gateway.execution.userId,
      sessionId: row.sessionId,
    });

    return Response.json({
      conversation: row,
      agentConnection: {
        agent: "InstructoriChatAgent",
        name: row.sessionId,
      },
    });
  } finally {
    await disconnect();
  }
}

export async function handleGetConversation(
  request: Request,
  env: WorkerEnv,
  agentId: string,
  sessionId: string,
): Promise<Response> {
  const gateway = await createRequestGateway({ request, agentId, env });
  const { client, disconnect } = createPrismaClient(env);
  try {
    const row = await client.conversation.findUnique({
      where: {
        sessionId_agentId: { sessionId, agentId },
      },
      include: {
        messageMetadata: {
          orderBy: { createdAt: "asc" },
          take: 100,
          select: {
            externalMessageId: true,
            role: true,
            createdAt: true,
          },
        },
      },
    });

    if (!row || row.userId !== gateway.execution.userId) {
      throw new GatewayError("NOT_FOUND", "Conversation not found", {
        status: 404,
      });
    }

    return Response.json({
      conversation: {
        id: row.id,
        sessionId: row.sessionId,
        agentId: row.agentId,
        locale: row.locale,
        lastMessageAt: row.lastMessageAt,
        messageMetadata: row.messageMetadata,
      },
      note: "Full message bodies are stored in the Durable Object chat agent, not Postgres.",
    });
  } finally {
    await disconnect();
  }
}