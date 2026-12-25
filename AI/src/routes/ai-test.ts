import { createAI } from "agents/models/ai-sdk";
import { generateText } from "ai";
import { z } from "zod";
import { getDefaultFastModelId } from "../platform/default-model-profiles.js";
import type { WorkerEnv } from "../env.js";

const FAST_MODEL = getDefaultFastModelId() as "@cf/meta/llama-3.1-8b-instruct-fp8-fast";

export const ALLOWED_TEST_MODELS = [
  FAST_MODEL,
  "@cf/zai-org/glm-4.7-flash",
] as const;

const testRequestSchema = z.object({
  prompt: z.string().min(1).max(2000).optional(),
  model: z.enum(ALLOWED_TEST_MODELS).optional(),
});

export type AiTestResponse = {
  model: string;
  text: string;
  generatedAt: string;
};

export async function handleAiTest(
  request: Request,
  env: WorkerEnv,
): Promise<Response> {
  if (!env.AI) {
    return Response.json(
      { error: "Workers AI binding is not configured" },
      { status: 500 },
    );
  }

  let prompt =
    "Reply with exactly one short sentence confirming the Instructori AI service is online.";
  let model: (typeof ALLOWED_TEST_MODELS)[number] = FAST_MODEL;

  if (request.method === "POST") {
    const contentType = request.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      const json: unknown = await request.json();
      const parsed = testRequestSchema.safeParse(json);
      if (!parsed.success) {
        return Response.json(
          { error: "Invalid body", issues: parsed.error.flatten() },
          { status: 400 },
        );
      }
      if (parsed.data.prompt) {
        prompt = parsed.data.prompt;
      }
      if (parsed.data.model) {
        model = parsed.data.model;
      }
    }
  }

  const ai = createAI({ binding: env.AI });

  try {
    const { text } = await generateText({
      model: ai(model),
      prompt,
    });

    const body: AiTestResponse = {
      model,
      text,
      generatedAt: new Date().toISOString(),
    };
    return Response.json(body);
  } catch (err) {
    return Response.json(
      {
        error: "LLM request failed",
        detail: err instanceof Error ? err.message : "unknown error",
      },
      { status: 502 },
    );
  }
}