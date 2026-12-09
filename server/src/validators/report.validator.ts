import { z } from "zod";

export const createReportSchema = z
  .object({
    targetType: z.enum(["listing", "user"]),
    target: z.string().trim().min(1, "Target ID is required"),
    reason: z.enum([
      "prohibited_item",
      "spam_scam",
      "inappropriate_content",
      "fake_account",
      "other",
    ]),
    details: z.string().trim().max(1000).optional(),
  })
  .strict();

export const resolveReportSchema = z
  .object({
    status: z.enum(["pending", "reviewed", "action_taken", "dismissed"]),
    resolutionNotes: z.string().trim().max(1000).optional(),
  })
  .strict();

export type CreateReportInput = z.infer<typeof createReportSchema>;
export type ResolveReportInput = z.infer<typeof resolveReportSchema>;
