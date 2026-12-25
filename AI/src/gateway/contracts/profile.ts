import { z } from "zod";

export const profileSchema = z.record(z.string(), z.unknown());