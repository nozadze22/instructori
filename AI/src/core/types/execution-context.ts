import { z } from "zod";

export const tenantContextSchema = z.object({
  tenantId: z.string().min(1).optional(),
  organizationId: z.string().min(1).optional(),
});

export type TenantContext = z.infer<typeof tenantContextSchema>;

export const agentExecutionContextSchema = z.object({
  requestId: z.string().min(1),
  agentId: z.string().min(1),
  userId: z.string().min(1),
  locale: z.string().min(2),
  role: z.string().min(1),
  permissions: z.array(z.string().min(1)).readonly(),
  sessionId: z.string().min(1),
  tenant: tenantContextSchema.optional(),
});

export type AgentExecutionContext = z.infer<typeof agentExecutionContextSchema>;

export type TrustedContextInput = {
  requestId: string;
  agentId: string;
  userId: string;
  locale: string;
  role: string;
  permissions: readonly string[];
  sessionId: string;
  tenant?: TenantContext;
};