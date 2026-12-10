import { z } from "zod";

const objectId = z
  .string()
  .trim()
  .regex(/^[a-f\d]{24}$/i, "Invalid ID");

export const listingConditionEnum = z.enum([
  "new",
  "like_new",
  "used",
  "very_good",
  "good",
  "acceptable",
]);

export const createOfferWithListingSchema = z
  .object({
    listingId: objectId,
    message: z.string().trim().max(500).optional(),
  })
  .strict();

export const createOfferInlineSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Title must be at least 3 characters")
      .max(120, "Title cannot exceed 120 characters"),
    description: z
      .string()
      .trim()
      .min(10, "Description must be at least 10 characters")
      .max(2000, "Description cannot exceed 2000 characters"),
    price: z.coerce.number().min(0, "Price must be zero or greater"),
    condition: listingConditionEnum,
    message: z.string().trim().max(500).optional(),
  })
  .strict();

export type CreateOfferWithListingInput = z.infer<
  typeof createOfferWithListingSchema
>;
export type CreateOfferInlineInput = z.infer<typeof createOfferInlineSchema>;

export type CreateOfferInput =
  | ({ mode: "listing" } & CreateOfferWithListingInput)
  | ({ mode: "inline"; images: string[] } & CreateOfferInlineInput);