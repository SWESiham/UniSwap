import type { Response } from "express";
import type { AuthRequest } from "../middlewares/auth.middleware";
import {
  AdminError,
  approveAdminListing,
  blockAdminUser,
  createAdminCategory,
  deleteAdminCategory,
  getAdminStats,
  getAdminUserDetails,
  listAdminActivity,
  listAdminCategories,
  listAdminListings,
  listAdminReports,
  listAdminUsers,
  rejectAdminListing,
  resolveAdminReport,
  unblockAdminUser,
  updateAdminCategory,
} from "../services/admin.service";
import {
  adminActivityQuerySchema,
  adminListingsQuerySchema,
  adminReportsQuerySchema,
  adminUsersQuerySchema,
  blockUserSchema,
  rejectListingSchema,
} from "../validators/admin.validator";
import {
  createCategorySchema,
  updateCategorySchema,
} from "../validators/category.validator";
import { resolveReportSchema } from "../validators/report.validator";

function paramId(req: AuthRequest): string {
  const raw = req.params.id;
  return Array.isArray(raw) ? (raw[0] ?? "") : (raw ?? "");
}

function handleAdminError(res: Response, error: unknown, fallback: string) {
  if (error instanceof AdminError) {
    res.status(error.status).json({ error: error.message, message: error.message });
    return;
  }
  console.error(fallback, error);
  res.status(500).json({ error: fallback, message: fallback });
}

export async function getStats(_req: AuthRequest, res: Response) {
  try {
    const stats = await getAdminStats();
    res.json(stats);
  } catch (error) {
    handleAdminError(res, error, "Failed to load admin statistics");
  }
}

export async function getActivity(req: AuthRequest, res: Response) {
  const parsed = adminActivityQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({
      error: "Invalid activity query parameters",
      message: "Invalid activity query parameters",
      details: parsed.error.issues,
    });
    return;
  }

  try {
    const result = await listAdminActivity(parsed.data);
    res.json(result);
  } catch (error) {
    handleAdminError(res, error, "Failed to load admin activity");
  }
}

export async function getUsers(req: AuthRequest, res: Response) {
  const parsed = adminUsersQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({
      error: "Invalid user query parameters",
      message: "Invalid user query parameters",
      details: parsed.error.issues,
    });
    return;
  }

  try {
    const result = await listAdminUsers(parsed.data);
    res.json(result);
  } catch (error) {
    handleAdminError(res, error, "Failed to load users");
  }
}

export async function getUserDetails(req: AuthRequest, res: Response) {
  try {
    const result = await getAdminUserDetails(paramId(req));
    res.json(result);
  } catch (error) {
    handleAdminError(res, error, "Failed to load user details");
  }
}

export async function blockUser(req: AuthRequest, res: Response) {
  const parsed = blockUserSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({
      error: "Invalid block payload",
      message: "Invalid block payload",
      details: parsed.error.issues,
    });
    return;
  }

  try {
    const result = await blockAdminUser(
      paramId(req),
      req.user!.id,
      parsed.data.reason
    );
    res.json({ message: "User blocked successfully", ...result });
  } catch (error) {
    handleAdminError(res, error, "Failed to block user");
  }
}

export async function unblockUser(req: AuthRequest, res: Response) {
  try {
    const result = await unblockAdminUser(paramId(req), req.user!.id);
    res.json({ message: "User unblocked successfully", ...result });
  } catch (error) {
    handleAdminError(res, error, "Failed to unblock user");
  }
}

export async function getListings(req: AuthRequest, res: Response) {
  const parsed = adminListingsQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({
      error: "Invalid listing query parameters",
      message: "Invalid listing query parameters",
      details: parsed.error.issues,
    });
    return;
  }

  try {
    const result = await listAdminListings(parsed.data);
    res.json(result);
  } catch (error) {
    handleAdminError(res, error, "Failed to load listings for moderation");
  }
}

export async function approveListing(req: AuthRequest, res: Response) {
  try {
    const listing = await approveAdminListing(paramId(req), req.user!.id);
    res.json({ message: "Listing approved successfully", listing });
  } catch (error) {
    handleAdminError(res, error, "Failed to approve listing");
  }
}

export async function rejectListing(req: AuthRequest, res: Response) {
  const parsed = rejectListingSchema.safeParse(req.body);
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? "Rejection reason is required";
    res.status(400).json({
      error: msg,
      message: msg,
      details: parsed.error.issues,
    });
    return;
  }

  try {
    const listing = await rejectAdminListing(
      paramId(req),
      parsed.data.reason,
      req.user!.id
    );
    res.json({ message: "Listing rejected successfully", listing });
  } catch (error) {
    handleAdminError(res, error, "Failed to reject listing");
  }
}

export async function getReports(req: AuthRequest, res: Response) {
  const parsed = adminReportsQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({
      error: "Invalid report query parameters",
      message: "Invalid report query parameters",
      details: parsed.error.issues,
    });
    return;
  }

  try {
    const result = await listAdminReports(parsed.data);
    res.json(result);
  } catch (error) {
    handleAdminError(res, error, "Failed to load reports");
  }
}

export async function updateReportStatus(req: AuthRequest, res: Response) {
  const parsed = resolveReportSchema.safeParse(req.body);
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? "Invalid report status payload";
    res.status(400).json({
      error: msg,
      message: msg,
      details: parsed.error.issues,
    });
    return;
  }

  try {
    const report = await resolveAdminReport(
      paramId(req),
      req.user!.id,
      parsed.data
    );
    res.json({ message: "Report updated successfully", report });
  } catch (error) {
    handleAdminError(res, error, "Failed to update report");
  }
}

export async function getCategories(_req: AuthRequest, res: Response) {
  try {
    const categories = await listAdminCategories();
    res.json({ categories });
  } catch (error) {
    handleAdminError(res, error, "Failed to load categories");
  }
}

export async function createCategory(req: AuthRequest, res: Response) {
  const parsed = createCategorySchema.safeParse(req.body);
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? "Invalid category data";
    res.status(400).json({
      error: msg,
      message: msg,
      details: parsed.error.issues,
    });
    return;
  }

  try {
    const category = await createAdminCategory(parsed.data, req.user!.id);
    res.status(201).json({ message: "Category created successfully", category });
  } catch (error) {
    handleAdminError(res, error, "Failed to create category");
  }
}

export async function updateCategory(req: AuthRequest, res: Response) {
  const parsed = updateCategorySchema.safeParse(req.body);
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? "Invalid category update data";
    res.status(400).json({
      error: msg,
      message: msg,
      details: parsed.error.issues,
    });
    return;
  }

  try {
    const category = await updateAdminCategory(
      paramId(req),
      parsed.data,
      req.user!.id
    );
    res.json({ message: "Category updated successfully", category });
  } catch (error) {
    handleAdminError(res, error, "Failed to update category");
  }
}

export async function deleteCategory(req: AuthRequest, res: Response) {
  try {
    await deleteAdminCategory(paramId(req), req.user!.id);
    res.json({ message: "Category deleted successfully" });
  } catch (error) {
    handleAdminError(res, error, "Failed to delete category");
  }
}
