import { z } from "zod";

export const systemMessageAudiences = ["INSTRUCTORS", "USERS", "ALL"] as const;

export type SystemMessageAudience = (typeof systemMessageAudiences)[number];

export const broadcastSystemMessageSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "სათაური სავალდებულოა")
    .max(200, "სათაური ძალიან გრძელია"),
  body: z
    .string()
    .trim()
    .min(1, "ტექსტი სავალდებულოა")
    .max(4000, "ტექსტი ძალიან გრძელია"),
  audience: z.enum(systemMessageAudiences),
});

export type BroadcastSystemMessageSchema = z.infer<
  typeof broadcastSystemMessageSchema
>;

export const defaultBroadcastSystemMessageValues: BroadcastSystemMessageSchema =
  {
    title: "",
    body: "",
    audience: "INSTRUCTORS",
  };

export const updateSystemMessageContentSchema =
  broadcastSystemMessageSchema.pick({
    title: true,
    body: true,
  });

export type UpdateSystemMessageContentSchema = z.infer<
  typeof updateSystemMessageContentSchema
>;