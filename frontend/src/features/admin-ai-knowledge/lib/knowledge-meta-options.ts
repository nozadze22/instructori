import {
  BookOpen,
  FileText,
  GraduationCap,
  Hash,
  HelpCircle,
  LayoutGrid,
  List,
  MessageCircleQuestion,
  Signpost,
  AlignLeft,
} from "lucide-react";

import {
  AI_KNOWLEDGE_CATEGORIES,
  AI_KNOWLEDGE_FORMATS,
} from "@/features/admin-ai-knowledge/lib/knowledge-categories";

const categoryIcons = {
  RULES: Signpost,
  DRIVING_EXAM: GraduationCap,
  FAQ: MessageCircleQuestion,
  PLATFORM: LayoutGrid,
  INSTRUCTOR_DOCS: BookOpen,
  HELP: HelpCircle,
} as const;

const formatIcons = {
  TEXT: AlignLeft,
  MARKDOWN: Hash,
  FAQ: List,
} as const;

const categoryDescriptions: Record<string, string> = {
  RULES: "ნიშნები, წესები, მოძრაობის რეგულაცია",
  DRIVING_EXAM: "გამოცდის პროცედურა და საჭიროებები",
  FAQ: "ხშირი კითხვები და პასუხები",
  PLATFORM: "Instructorebi — ფუნქციები და გამოყენება",
  INSTRUCTOR_DOCS: "ინსტრუქტორის სახელმძღვანელო",
  HELP: "დახმარება და მხარდაჭერა",
};

const formatDescriptions: Record<string, string> = {
  TEXT: "ჩვეულებრივი ტექსტი",
  MARKDOWN: "სათაურები და სიები Markdown-ით",
  FAQ: "JSON ან ერთი კითხვა–პასუხი",
};

export const knowledgeCategoryOptions = AI_KNOWLEDGE_CATEGORIES.map((item) => ({
  value: item.value,
  label: item.label,
  description: categoryDescriptions[item.value] ?? "",
  icon: categoryIcons[item.value] ?? FileText,
}));

export const knowledgeFormatOptions = AI_KNOWLEDGE_FORMATS.map((item) => ({
  value: item.value,
  label: item.label,
  description: formatDescriptions[item.value] ?? "",
  icon: formatIcons[item.value] ?? FileText,
}));

export const knowledgeListCategoryChips = [
  { value: "all" as const, label: "ყველა" },
  ...AI_KNOWLEDGE_CATEGORIES.map((item) => ({
    value: item.value,
    label: item.label.split(" / ")[0] ?? item.label,
  })),
];