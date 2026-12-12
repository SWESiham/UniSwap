import { z } from "zod";

export const listingContactSchema = z
  .object({
    message: z.string().trim().max(500).optional(),
  })
  .strict();

export type ListingContactInput = z.infer<typeof listingContactSchema>;