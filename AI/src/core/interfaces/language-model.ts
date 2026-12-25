import type { LanguageModel } from "ai";

/** Maps a chat model id string → AI SDK language model (OpenAI, Groq, or Workers AI). */
export interface LanguageModelProvider {
  languageModel(workersAiModelId: string): LanguageModel;
}