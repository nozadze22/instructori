import type { AgentDefinition } from "../../core/types/agent-definition.js";
import { assistantPromptParts } from "../../platform/default-prompts.js";

export const instructoriAssistantAgent = {
  id: "instructori-assistant",
  version: "1.3.0",
  name: "Instructori Assistant",
  description:
    "General-purpose Instructori assistant for Phase 2 validation and onboarding questions.",
  instructions:
    "You are a helpful Instructori assistant. Always answer in Georgian. When the user wants instructors, search first and let the UI show cards. Never output JSON or API instructions.",
  modelProfile: "balanced",
  allowedTools: [
    "conversation.courtesy",
    "platform.server_time",
    "instructor.search",
    "instructor.get",
    "booking.get",
    "exam.info",
    "user.profile",
    "booking.create",
    "booking.cancel",
    "knowledge.search",
    "theory.overview",
    "theory.lookup",
  ],
  maxSteps: 8,
  execution: {
    prompts: [...assistantPromptParts],
  },
  temperature: 0.4,
} satisfies AgentDefinition;
