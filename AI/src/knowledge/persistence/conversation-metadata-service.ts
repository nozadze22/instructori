import type { PrismaClient } from "../../generated/prisma/client.js";
import type { AgentExecutionContext } from "../../core/types/execution-context.js";
import { conversationTitleFromQuestion } from "../conversation-title.js";
import { sha256Hex } from "../utils/text.js";

export type ChatMessageRef = {
  id: string;
  role: string;
  textPreview?: string | undefined;
};

export class ConversationMetadataService {
  constructor(private readonly prisma: PrismaClient) {}

  async touchConversation(
    ctx: AgentExecutionContext,
    durableObjectId?: string,
  ): Promise<string> {
    const conversation = await this.prisma.conversation.upsert({
      where: {
        sessionId_agentId: {
          sessionId: ctx.sessionId,
          agentId: ctx.agentId,
        },
      },
      create: {
        agentId: ctx.agentId,
        userId: ctx.userId,
        sessionId: ctx.sessionId,
        locale: ctx.locale,
        durableObjectId: durableObjectId ?? null,
        lastMessageAt: new Date(),
      },
      update: {
        locale: ctx.locale,
        durableObjectId: durableObjectId ?? null,
        lastMessageAt: new Date(),
      },
      select: { id: true },
    });
    return conversation.id;
  }

  async setTitleIfEmpty(
    conversationId: string,
    firstQuestion: string | undefined,
  ): Promise<void> {
    const title = conversationTitleFromQuestion(firstQuestion);
    if (!title) return;
    await this.prisma.conversation.updateMany({
      where: {
        id: conversationId,
        OR: [{ title: null }, { title: "" }],
      },
      data: { title },
    });
  }

  async recordMessageMetadata(
    conversationId: string,
    message: ChatMessageRef,
  ): Promise<void> {
    const contentHash = message.textPreview
      ? await sha256Hex(message.textPreview)
      : null;

    await this.prisma.messageMetadata.upsert({
      where: {
        conversationId_externalMessageId: {
          conversationId,
          externalMessageId: message.id,
        },
      },
      create: {
        conversationId,
        externalMessageId: message.id,
        role: message.role,
        contentHash,
      },
      update: {
        role: message.role,
        contentHash,
      },
    });
  }

  async recordAgentUsage(input: {
    conversationId?: string;
    requestId: string;
    agentId: string;
    userId: string;
    modelId: string;
    latencyMs?: number;
  }): Promise<void> {
    await this.prisma.agentUsage.create({
      data: {
        requestId: input.requestId,
        agentId: input.agentId,
        userId: input.userId,
        modelId: input.modelId,
        ...(input.conversationId !== undefined
          ? { conversationId: input.conversationId }
          : {}),
        ...(input.latencyMs !== undefined ? { latencyMs: input.latencyMs } : {}),
      },
    });
  }
}