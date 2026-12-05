import { z } from "zod";

export const adminPaginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
});

export const adminUsersQuerySchema = adminPaginationSchema.extend({
  search: z.string().trim().max(100).optional(),
  role: z.enum(["user", "admin", "all"]).optional(),
  status: z.enum(["active", "blocked", "all"]).optional(),
  faculty: z.string().trim().max(100).optional(),
});

export const blockUserSchema = z
  .object({
    reason: z.string().trim().max(500).optional(),
  })
  .strict();

export const adminListingsQuerySchema = adminPaginationSchema.extend({
  search: z.string().trim().max(100).optional(),
  approvalStatus: z.enum(["pending", "approved", "rejected", "all"]).optional(),
  status: z.enum(["active", "sold", "deleted", "all"]).optional(),
  category: z.string().trim().max(100).optional(),
});

export const rejectListingSchema = z
  .object({
    reason: z
      .string()
      .trim()
      .min(3, "Rejection reason must be at least 3 characters")
      .max(500, "Rejection reason cannot exceed 500 characters"),
  })
  .strict();

export const adminReportsQuerySchema = adminPaginationSchema.extend({
  search: z.string().trim().max(100).optional(),
  status: z
    .enum(["pending", "reviewed", "action_taken", "dismissed", "all"])
    .optional(),
  targetType: z.enum(["listing", "user", "all"]).optional(),
  reason: z
    .enum([
      "prohibited_item",
      "spam_scam",
      "inappropriate_content",
      "fake_account",
      "other",
      "all",
    ])
    .optional(),
});

export const adminActivityQuerySchema = adminPaginationSchema.extend({
  action: z
    .enum([
      "block_user",
      "unblock_user",
      "approve_listing",
      "reject_listing",
      "update_report",
      "create_category",
      "update_category",
      "delete_category",
      "all",
    ])
    .optional(),
});
