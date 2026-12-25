import { instructoriAssistantAgent } from "../agents/definitions/instructori-assistant.js";
import { getPlatformRegistries } from "../core/platform.js";
import { defaultModelProfiles } from "./default-model-profiles.js";
import { defaultPrompts } from "./default-prompts.js";
import { registerInstructoriTools } from "../tools/instructori/register-instructori-tools.js";
import { registerPlatformTools } from "../tools/register-platform-tools.js";

let bootstrapped = false;

/** Register declarative agents, tools, models, and prompts (idempotent). */
export function ensurePlatformBootstrapped(): void {
  if (bootstrapped) {
    return;
  }

  const registries = getPlatformRegistries();

  for (const profile of defaultModelProfiles) {
    if (!registries.models.list().some((p) => p.id === profile.id)) {
      registries.models.register(profile);
    }
  }

  registerPlatformTools(registries.tools);
  registerInstructoriTools(registries.tools);

  for (const prompt of defaultPrompts) {
    if (
      !registries.prompts
        .list()
        .some((p) => p.id === prompt.id && p.version === prompt.version)
    ) {
      registries.prompts.register(prompt);
    }
  }

  if (!registries.agents.has(instructoriAssistantAgent.id)) {
    registries.agents.register(instructoriAssistantAgent);
  }

  bootstrapped = true;
}

export function resetPlatformBootstrapForTests(): void {
  bootstrapped = false;
}