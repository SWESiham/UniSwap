import { z } from "zod";

const objectId = z
  .string()
  .trim()
  .regex(/^[a-f\d]{24}$/i, "Invalid ID");

export const createOfferSchema = z
  .object({
    listingId: objectId,
    message: z.string().trim().max(500).optional(),
  })
  .strict();

export type CreateOfferInput = z.infer<typeof createOfferSchema>;