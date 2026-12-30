import { AIChatAgent } from "@cloudflare/ai-chat";
import type { Connection } from "agents";
import { convertToModelMessages, stepCountIs, streamText } from "ai";
import { ToolFactory } from "../../core/orchestration/tool-factory-class.js";
import { resolveSystemPrompt } from "../../core/orchestration/resolve-system-prompt.js";
import { getPlatformRegistries } from "../../core/platform.js";
import type { ClockGateway, ToolGateways } from "../../core/types/tool.js";
import { createRequestGateway } from "../../gateway/create-request-gateway.js";
import { mapErrorForAgent } from "../../gateway/errors/error-mapping.js";
import { createKnowledgeServices } from "../../knowledge/create-knowledge-services.js";
import { extractFirstUserText } from "../../knowledge/conversation-title.js";
import { ensurePlatformBootstrapped } from "../../platform/bootstrap.js";
import { TRUSTED_CONTEXT_HEADERS } from "../../core/context/resolve-trusted-context.js";
import { assertConversationOwnership } from "../../api/v1/conversation-ownership.js";
import {
  authFromHandshakeUrl,
  requestFromChatOptions,
  WS_AUTH_STORAGE_KEY,
  type ChatTurnOptions,
  type StoredWsAuth,
} from "./chat-options.js";
import {
  appendRagToSystemPrompt,
  extractLatestUserText,
} from "./rag-prompt.js";
import type { WorkerEnv } from "../../env.js";
import {
  createLanguageModelProvider,
  resolveChatModelId,
} from "../llm/llm-provider.js";
import { resolveChatGenerationSettings } from "./chat-generation-settings.js";
import {
  ASSISTANT_MAX_USER_QUESTIONS,
  countUserQuestions,
} from "../../knowledge/conversation-limits.js";

export type PlatformChatAgentOptions = {
  /** Declarative agent id from AgentRegistry */
  agentId: string;
};

function createClockGateway(): ClockGateway {
  return {
    nowIso: () => new Date().toISOString(),
  };
}

/**
 * Reusable chat orchestration for any registered AgentDefinition.
 * Contains no business rules — only registry resolution and AI SDK wiring.
 */
export abstract class PlatformChatAgent extends AIChatAgent<Env> {
  protected abstract getPlatformAgentId(): string;

  /**
   * Browser WebSocket cannot send custom auth headers. Persist the handshake
   * query (`access_token`, local `instructori_user_id` / `instructori_role`)
   * so chat turns can authenticate.
   */
  async onConnect(
    _connection: Connection,
    context: { request: Request },
  ): Promise<void> {
    const auth = authFromHandshakeUrl(context.request.url);
    await this.ctx.storage.put(WS_AUTH_STORAGE_KEY, auth);
  }

  async onChatMessage(
    _onFinish?: unknown,
    options?: ChatTurnOptions,
  ): Promise<Response> {
    const startedAt = Date.now();
    ensurePlatformBootstrapped();
    const registries = getPlatformRegistries();
    const agentId = this.getPlatformAgentId();
    const agent = registries.agents.get(agentId);

    const workerEnv = this.env as WorkerEnv;
    const storedAuth =
      (await this.ctx.storage.get<StoredWsAuth>(WS_AUTH_STORAGE_KEY)) ?? {};
    const baseRequest = requestFromChatOptions(options, storedAuth);
    const headers = new Headers(baseRequest.headers);
    const sessionId =
      headers.get(TRUSTED_CONTEXT_HEADERS.sessionId)?.trim() || this.name;
    headers.set(TRUSTED_CONTEXT_HEADERS.sessionId, sessionId);
    const request = new Request(baseRequest.url, { headers });

    let gatewayBundle;
    try {
      gatewayBundle = await createRequestGateway({
        request,
        agentId,
        env: this.env,
      });
      await assertConversationOwnership(
        this.env,
        gatewayBundle.execution,
        sessionId,
      );
    } catch (err) {
      const safe = mapErrorForAgent(err);
      return new Response(
        safe.code === "UNAUTHORIZED"
          ? "სესია ვერ დადასტურდა. განაახლე გვერდი და თავიდან შეხვდი."
          : "ჩატის მოთხოვნა ვერ შესრულდა. სცადე ხელახლა.",
        {
          status: 200,
          headers: { "content-type": "text/plain; charset=utf-8" },
        },
      );
    }

    const { execution, instructori } = gatewayBundle;
    const knowledgeServices = createKnowledgeServices(this.env);

    const modelId = resolveChatModelId(workerEnv, agent.modelProfile);
    const modelProvider = createLanguageModelProvider(workerEnv);
    let system = resolveSystemPrompt(agent, registries.prompts);

    const threadMessages = this.messages as Array<{
      id?: string;
      role: string;
      parts?: Array<{ type?: string; text?: string }>;
    }>;
    const userQuestionCount = countUserQuestions(threadMessages);
    if (userQuestionCount > ASSISTANT_MAX_USER_QUESTIONS) {
      await knowledgeServices.disconnect();
      return new Response(
        "ამ საუბარში 40 კითხვის ლიმიტი ამოიწურა. გახსენი ახალი ჩატი და გააგრძელე იქ.",
        {
          status: 200,
          headers: { "content-type": "text/plain; charset=utf-8" },
        },
      );
    }

    const userQuery = extractLatestUserText(threadMessages);
    if (userQuery) {
      try {
        const rag = await knowledgeServices.retrieval.buildRagContext({
          query: userQuery,
          locale: execution.locale,
          topK: 5,
        });
        system = appendRagToSystemPrompt(system, rag.contextText);
      } catch {
        system = appendRagToSystemPrompt(system, "");
      }
    }

    const gateways: ToolGateways = { clock: createClockGateway() };
    const toolFactory = new ToolFactory(registries.tools);
    const tools = toolFactory.createForAgent(agent, {
      execution,
      gateways,
      instructori,
      knowledge: knowledgeServices.retrieval,
      logToolCalls:
        workerEnv.AI_TOOL_LOG === "true" ||
        workerEnv.ENVIRONMENT === "development" ||
        workerEnv.ENVIRONMENT === "local",
    });

    const generation = resolveChatGenerationSettings(workerEnv);

    const result = streamText({
      model: modelProvider.languageModel(modelId),
      system,
      temperature: agent.temperature,
      maxOutputTokens: generation.maxOutputTokens,
      frequencyPenalty: generation.frequencyPenalty,
      presencePenalty: generation.presencePenalty,
      messages: await convertToModelMessages(this.messages),
      tools,
      stopWhen: stepCountIs(agent.maxSteps),
    });

    const response = result.toUIMessageStreamResponse();

    const durableId = this.ctx.id.toString();
    this.ctx.waitUntil(
      (async () => {
        try {
          const conversationId =
            await knowledgeServices.conversations.touchConversation(
              execution,
              durableId,
            );
          await knowledgeServices.conversations.setTitleIfEmpty(
            conversationId,
            extractFirstUserText(
              this.messages as Array<{
                role?: string;
                parts?: Array<{ type?: string; text?: string }>;
              }>,
            ),
          );
          for (const message of this.messages as Array<{
            id?: string;
            role?: string;
            parts?: Array<{ type?: string; text?: string }>;
          }>) {
            if (!message.id || !message.role) continue;
            const preview = message.parts
              ?.filter((part) => part.type === "text" && part.text)
              .map((part) => part.text)
              .join("")
              .slice(0, 200);
            await knowledgeServices.conversations.recordMessageMetadata(
              conversationId,
              {
                id: message.id,
                role: message.role,
                textPreview: preview,
              },
            );
          }
          await knowledgeServices.conversations.recordAgentUsage({
            conversationId,
            requestId: execution.requestId,
            agentId: execution.agentId,
            userId: execution.userId,
            modelId,
            latencyMs: Date.now() - startedAt,
          });
        } finally {
          await knowledgeServices.disconnect();
        }
      })(),
    );

    return response;
  }
}