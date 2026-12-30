import { tool } from "ai";
import { z } from "zod";
import type { PlatformToolDefinition } from "../core/types/tool.js";

export const courtesyIntentSchema = z.enum([
  "greet",
  "farewell",
  "thanks",
  "help",
  "how_are_you",
  "smalltalk",
]);

const inputSchema = z.object({
  intent: courtesyIntentSchema.describe(
    "greet for გამარჯობა, farewell for ნახვამდის, thanks for მადლობა, help for what can you do, how_are_you, or smalltalk",
  ),
});

const outputSchema = z.object({
  intent: courtesyIntentSchema,
  reply: z.string(),
});

const REPLIES: Record<z.infer<typeof courtesyIntentSchema>, string> = {
  greet:
    "გამარჯობა! მე ინსტრუქტორების ასისტენტი ვარ. შემიძლია დაგეხმარო ინსტრუქტორის პოვნაში, თეორიის ბილეთებში, გამოცდის ინფორმაციაში და პლატფორმის კითხვებში. რით დავიწყოთ?",
  farewell: "ნახვამდის! როცა დაგჭირდება, ისევ მომწერე.",
  thanks: "არაფრის! თუ კიდევ რამე გჭირდება, აქ ვარ.",
  help: "შემიძლია მოგიძებნო ინსტრუქტორი, აგიხსნა თეორიის ბილეთის კითხვა და სწორი პასუხი, გამოცდის ეტაპები და პლატფორმის კითხვები. რა გაინტერესებს?",
  how_are_you:
    "კარგად ვარ, მადლობა. შენ როგორ ხარ? რით შემიძლია დაგეხმარო?",
  smalltalk:
    "გასაგებია. თუ გინდა, ინსტრუქტორზე, გამოცდაზე ან პლატფორმაზე გკითხე.",
};

const TOOL_DESCRIPTION =
  "Use for greetings, goodbye, thanks, how-are-you, small talk, and questions about what the assistant can do. Returns a ready Georgian reply.";

export const conversationCourtesyTool: PlatformToolDefinition<
  z.infer<typeof inputSchema>,
  z.infer<typeof outputSchema>
> = {
  id: "conversation.courtesy",
  description: TOOL_DESCRIPTION,
  inputSchema,
  outputSchema,
  effect: "read",
  requiredPermissions: ["ai:tools:read"],
  requiresApproval: false,
  create() {
    return tool({
      description: TOOL_DESCRIPTION,
      inputSchema,
      execute: async (input) => {
        const parsed = inputSchema.parse(input);
        return outputSchema.parse({
          intent: parsed.intent,
          reply: REPLIES[parsed.intent],
        });
      },
    });
  },
};

export function courtesyReply(
  intent: z.infer<typeof courtesyIntentSchema>,
): string {
  return REPLIES[intent];
}
