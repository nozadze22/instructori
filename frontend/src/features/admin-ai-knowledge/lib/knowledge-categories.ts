export const AI_KNOWLEDGE_CATEGORY_VALUES = [
  "RULES",
  "DRIVING_EXAM",
  "FAQ",
  "PLATFORM",
  "INSTRUCTOR_DOCS",
  "HELP",
] as const;

export const AI_KNOWLEDGE_FORMAT_VALUES = ["TEXT", "MARKDOWN", "FAQ"] as const;

export const AI_KNOWLEDGE_CATEGORIES = [
  { value: "RULES", label: "სამართავო წესები / ნიშნები" },
  { value: "DRIVING_EXAM", label: "გამოცდა" },
  { value: "FAQ", label: "FAQ" },
  { value: "PLATFORM", label: "პლატფორმა" },
  { value: "INSTRUCTOR_DOCS", label: "ინსტრუქტორის დოკუმენტაცია" },
  { value: "HELP", label: "დახმარება" },
] as const;

export type AiKnowledgeCategory =
  (typeof AI_KNOWLEDGE_CATEGORIES)[number]["value"];

export const AI_KNOWLEDGE_FORMATS = [
  { value: "TEXT", label: "ტექსტი" },
  { value: "MARKDOWN", label: "Markdown" },
  { value: "FAQ", label: "FAQ (JSON)" },
] as const;

export type AiKnowledgeFormat =
  (typeof AI_KNOWLEDGE_FORMATS)[number]["value"];

export function knowledgeCategoryLabel(value: string): string {
  return (
    AI_KNOWLEDGE_CATEGORIES.find((item) => item.value === value)?.label ?? value
  );
}

export function knowledgeFormatLabel(value: string): string {
  return (
    AI_KNOWLEDGE_FORMATS.find((item) => item.value === value)?.label ?? value
  );
}