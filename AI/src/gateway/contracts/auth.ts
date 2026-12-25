import { z } from "zod";

export const authUserSchema = z.object({
  userId: z.string().min(1),
  email: z.string().email(),
  fullName: z.string(),
  role: z.enum(["ADMIN", "INSTRUCTOR", "USER"]),
  accessStatus: z.enum(["PENDING", "ACTIVE", "BLOCKED"]),
  accessSource: z.enum(["ADMIN", "PAYMENT"]).nullable(),
  instructorCode: z.string().nullable().optional(),
  instructorPackageAccess: z.enum(["ACTIVE", "EXPIRED"]).nullable().optional(),
  instructorOnFreePackage: z.boolean().optional(),
});

export type AuthUserDto = z.infer<typeof authUserSchema>;