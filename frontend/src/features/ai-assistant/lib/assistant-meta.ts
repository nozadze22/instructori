/** Shown in the assistant UI — keep in sync with `AI/src/agents/definitions/instructori-assistant.ts`. */
export const ASSISTANT_DISPLAY = {
  name: "ინსტრუქტორების ასისტენტი",
  provider: "Groq",
  chatModel: "GPT OSS 20B",
  chatModelId: "openai/gpt-oss-20b",
  embeddingModel: "BGE Small (Workers AI)",
  capabilities:
    "მისალმება, ინსტრუქტორების ძებნა, თეორიის ბილეთები, გამოცდის ინფო და პლატფორმის კითხვები",
} as const;