import { z } from "zod";

export const instructorCatalogPreviewSchema = z.object({
  items: z.array(z.record(z.string(), z.unknown())),
  total: z.number(),
  limit: z.number(),
});

export const instructorPublicProfileSchema = z.record(z.string(), z.unknown());