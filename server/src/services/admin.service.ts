import mongoose from "mongoose";
import User from "../models/User";
import Listing from "../models/Listing";
import Category from "../models/Category";
import Report, {
  type ReportReason,
  type ReportStatus,
  type ReportTargetType,
} from "../models/Report";
import AdminActivity, {
  type AdminActionTargetType,
  type AdminActionType,
} from "../models/AdminActivity";
import type {
  CreateCategoryInput,
  UpdateCategoryInput,
} from "../validators/category.validator";
import type { ResolveReportInput } from "../validators/report.validator";

export class AdminError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function assertValidObjectId(id: string, label: string): void {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new AdminError(400, `Invalid ${label} ID`);
  }
}

function formatDayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

async function logAdminActivity(params: {
  adminId?: string | undefined;
  action: AdminActionType;
  targetType: AdminActionTargetType;
  targetId: string;
  summary: string;
  details?: string | undefined;
}): Promise<void> {
  if (!params.adminId || !mongoose.isObjectIdOrHexString(params.adminId)) return;
  try {
    await AdminActivity.create({
      admin: params.adminId,
      action: params.action,
      targetType: params.targetType,
      targetId: params.targetId,
      summary: params.summary,
      ...(params.details !== undefined ? { details: params.details } : {}),
    });
  } catch {
    // Audit logging should never fail the primary moderation operation
  }
}

export async function getAdminStats() {
  const now = new Date();
  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setUTCHours(0, 0, 0, 0);
  sevenDaysAgo.setUTCDate(sevenDaysAgo.getUTCDate() - 6);

  const [
    totalUsers,
    blockedUsers,
    adminUsers,
    totalListings,
    pendingListings,
    approvedListings,
    rejectedListings,
    soldListings,
    totalReports,
    pendingReports,
    resolvedReports,
    totalCategories,
    activeCategories,
    userTrendRaw,
    listingTrendRaw,
    reportTrendRaw,
    categories,
    categoryCountsRaw,
    recentPendingListings,
    recentPendingReports,
    recentAdminActions,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ isBlocked: true }),
    User.countDocuments({ role: "admin" }),
    Listing.countDocuments({ status: { $ne: "deleted" } }),
    Listing.countDocuments({ approvalStatus: "pending", status: { $ne: "deleted" } }),
    Listing.countDocuments({ isApproved: true, status: { $ne: "deleted" } }),
    Listing.countDocuments({ approvalStatus: "rejected", status: { $ne: "deleted" } }),
    Listing.countDocuments({ $or: [{ isSold: true }, { status: "sold" }] }),
    Report.countDocuments(),
    Report.countDocuments({ status: "pending" }),
    Report.countDocuments({ status: { $in: ["reviewed", "action_taken", "dismissed"] } }),
    Category.countDocuments(),
    Category.countDocuments({ isActive: true }),
    User.aggregate<{ _id: string; count: number }>([
      { $match: { createdAt: { $gte: sevenDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          count: { $sum: 1 },
        },
      },
    ]),
    Listing.aggregate<{ _id: string; count: number }>([
      { $match: { createdAt: { $gte: sevenDaysAgo }, status: { $ne: "deleted" } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          count: { $sum: 1 },
        },
      },
    ]),
    Report.aggregate<{ _id: string; count: number }>([
      { $match: { createdAt: { $gte: sevenDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          count: { $sum: 1 },
        },
      },
    ]),
    Category.find().sort({ name: 1 }).lean(),
    Listing.aggregate<{
      _id: mongoose.Types.ObjectId;
      total: number;
      approved: number;
      pending: number;
    }>([
      { $match: { status: { $ne: "deleted" } } },
      {
        $group: {
          _id: "$category",
          total: { $sum: 1 },
          approved: {
            $sum: { $cond: [{ $eq: ["$isApproved", true] }, 1, 0] },
          },
          pending: {
            $sum: { $cond: [{ $eq: ["$approvalStatus", "pending"] }, 1, 0] },
          },
        },
      },
    ]),
    Listing.find({ approvalStatus: "pending", status: { $ne: "deleted" } })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate("seller", "name email faculty")
      .populate("category", "name")
      .lean(),
    Report.find({ status: "pending" })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate("reporter", "name email")
      .lean(),
    AdminActivity.find()
      .sort({ createdAt: -1 })
      .limit(8)
      .populate("admin", "name email")
      .lean(),
  ]);

  const userTrendMap = new Map(userTrendRaw.map((row) => [row._id, row.count]));
  const listingTrendMap = new Map(listingTrendRaw.map((row) => [row._id, row.count]));
  const reportTrendMap = new Map(reportTrendRaw.map((row) => [row._id, row.count]));

  const weeklyTrends = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(sevenDaysAgo);
    day.setUTCDate(sevenDaysAgo.getUTCDate() + index);
    const key = formatDayKey(day);
    const label = day.toLocaleDateString("en-US", {
      weekday: "short",
      timeZone: "UTC",
    });
    return {
      date: key,
      label,
      users: userTrendMap.get(key) ?? 0,
      listings: listingTrendMap.get(key) ?? 0,
      reports: reportTrendMap.get(key) ?? 0,
    };
  });

  const catCountMap = new Map(
    categoryCountsRaw
      .filter((row) => row._id != null)
      .map((row) => [row._id.toString(), row])
  );

  const categoryBreakdown = categories.map((cat) => {
    const counts = catCountMap.get(cat._id.toString());
    return {
      _id: cat._id.toString(),
      name: cat.name,
      isActive: cat.isActive,
      listingCount: counts?.total ?? 0,
      approvedCount: counts?.approved ?? 0,
      pendingCount: counts?.pending ?? 0,
    };
  });

  return {
    summary: {
      totalUsers,
      activeUsers: totalUsers - blockedUsers,
      blockedUsers,
      adminUsers,
      totalListings,
      pendingListings,
      approvedListings,
      rejectedListings,
      soldListings,
      totalReports,
      pendingReports,
      resolvedReports,
      totalCategories,
      activeCategories,
    },
    weeklyTrends,
    categoryBreakdown,
    recentActivity: {
      pendingListings: recentPendingListings,
      pendingReports: recentPendingReports,
      adminActions: recentAdminActions,
    },
  };
}

export interface ListUsersParams {
  page: number;
  limit: number;
  search?: string | undefined;
  role?: "user" | "admin" | "all" | undefined;
  status?: "active" | "blocked" | "all" | undefined;
  faculty?: string | undefined;
}

export async function listAdminUsers(params: ListUsersParams) {
  const filter: Record<string, unknown> = {};

  if (params.search) {
    const regex = new RegExp(escapeRegex(params.search), "i");
    filter.$or = [{ name: regex }, { email: regex }, { faculty: regex }, { department: regex }];
  }
  if (params.role && params.role !== "all") {
    filter.role = params.role;
  }
  if (params.status === "blocked") {
    filter.isBlocked = true;
  } else if (params.status === "active") {
    filter.isBlocked = false;
  }
  if (params.faculty) {
    filter.faculty = new RegExp(escapeRegex(params.faculty), "i");
  }

  const skip = (params.page - 1) * params.limit;

  const [users, total] = await Promise.all([
    User.find(filter)
      .select("name email faculty department role isBlocked createdAt updatedAt")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(params.limit)
      .lean(),
    User.countDocuments(filter),
  ]);

  const userIds = users.map((u) => u._id);
  const listingCounts = await Listing.aggregate<{ _id: mongoose.Types.ObjectId; count: number }>([
    { $match: { seller: { $in: userIds }, status: { $ne: "deleted" } } },
    { $group: { _id: "$seller", count: { $sum: 1 } } },
  ]);
  const countMap = new Map(listingCounts.map((item) => [item._id.toString(), item.count]));

  const items = users.map((u) => ({
    ...u,
    _id: u._id.toString(),
    listingsCount: countMap.get(u._id.toString()) ?? 0,
  }));

  return {
    users: items,
    total,
    page: params.page,
    limit: params.limit,
    totalPages: Math.max(1, Math.ceil(total / params.limit)),
  };
}

export async function getAdminUserDetails(userId: string) {
  assertValidObjectId(userId, "user");

  const user = await User.findById(userId)
    .select("name email faculty department role isBlocked createdAt updatedAt")
    .lean();

  if (!user) {
    throw new AdminError(404, "User not found");
  }

  const [recentListings, totalListings, reportsAgainstUser, reportsFiledByUser] =
    await Promise.all([
      Listing.find({ seller: userId, status: { $ne: "deleted" } })
        .sort({ createdAt: -1 })
        .limit(6)
        .populate("category", "name")
        .select("title price approvalStatus status isApproved isSold createdAt category")
        .lean(),
      Listing.countDocuments({ seller: userId, status: { $ne: "deleted" } }),
      Report.countDocuments({ targetType: "user", target: userId }),
      Report.countDocuments({ reporter: userId }),
    ]);

  return {
    user: {
      ...user,
      _id: user._id.toString(),
      listingsCount: totalListings,
      reportsAgainstCount: reportsAgainstUser,
      reportsFiledCount: reportsFiledByUser,
    },
    recentListings,
  };
}

export async function blockAdminUser(
  targetUserId: string,
  actingAdminId: string,
  reason?: string
) {
  assertValidObjectId(targetUserId, "user");
  if (targetUserId === actingAdminId) {
    throw new AdminError(400, "You cannot block your own admin account");
  }

  const target = await User.findById(targetUserId);
  if (!target) {
    throw new AdminError(404, "User not found");
  }
  if (target.role === "admin") {
    throw new AdminError(403, "Admin accounts cannot be blocked");
  }

  const updated = await User.findByIdAndUpdate(
    targetUserId,
    { $set: { isBlocked: true }, $inc: { tokenVersion: 1 } },
    { returnDocument: "after" }
  ).select("name email faculty department role isBlocked createdAt updatedAt");

  await logAdminActivity({
    adminId: actingAdminId,
    action: "block_user",
    targetType: "user",
    targetId: targetUserId,
    summary: `Blocked user ${target.name} (${target.email})`,
    details: reason,
  });

  return {
    user: updated,
    ...(reason ? { reason } : {}),
  };
}

export async function unblockAdminUser(targetUserId: string, actingAdminId?: string) {
  assertValidObjectId(targetUserId, "user");

  const updated = await User.findByIdAndUpdate(
    targetUserId,
    { $set: { isBlocked: false } },
    { returnDocument: "after" }
  ).select("name email faculty department role isBlocked createdAt updatedAt");

  if (!updated) {
    throw new AdminError(404, "User not found");
  }

  await logAdminActivity({
    adminId: actingAdminId,
    action: "unblock_user",
    targetType: "user",
    targetId: targetUserId,
    summary: `Unblocked user ${updated.name} (${updated.email})`,
  });

  return { user: updated };
}

export interface ListListingsParams {
  page: number;
  limit: number;
  search?: string | undefined;
  approvalStatus?: "pending" | "approved" | "rejected" | "all" | undefined;
  status?: "active" | "sold" | "deleted" | "all" | undefined;
  category?: string | undefined;
}

export async function listAdminListings(params: ListListingsParams) {
  const filter: Record<string, unknown> = {};

  if (params.search) {
    const regex = new RegExp(escapeRegex(params.search), "i");
    filter.$or = [{ title: regex }, { description: regex }, { brand: regex }, { faculty: regex }];
  }
  if (params.approvalStatus && params.approvalStatus !== "all") {
    filter.approvalStatus = params.approvalStatus;
  }
  if (params.status && params.status !== "all") {
    filter.status = params.status;
  } else if (!params.status) {
    filter.status = { $ne: "deleted" };
  }
  if (params.category) {
    assertValidObjectId(params.category, "category");
    filter.category = params.category;
  }

  const skip = (params.page - 1) * params.limit;

  const [listings, total] = await Promise.all([
    Listing.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(params.limit)
      .populate("seller", "name email faculty department isBlocked")
      .populate("category", "name isActive")
      .lean(),
    Listing.countDocuments(filter),
  ]);

  return {
    listings,
    total,
    page: params.page,
    limit: params.limit,
    totalPages: Math.max(1, Math.ceil(total / params.limit)),
  };
}

export async function approveAdminListing(listingId: string, actingAdminId?: string) {
  assertValidObjectId(listingId, "listing");

  const existing = await Listing.findById(listingId).select("status");
  if (!existing) {
    throw new AdminError(404, "Listing not found");
  }
  if (existing.status === "deleted") {
    throw new AdminError(400, "Cannot moderate a deleted listing");
  }

  const listing = await Listing.findByIdAndUpdate(
    listingId,
    {
      $set: {
        isApproved: true,
        approvalStatus: "approved",
        rejectionReason: "",
      },
    },
    { returnDocument: "after", runValidators: true }
  )
    .populate("seller", "name email faculty department")
    .populate("category", "name");

  if (!listing) {
    throw new AdminError(404, "Listing not found");
  }

  await logAdminActivity({
    adminId: actingAdminId,
    action: "approve_listing",
    targetType: "listing",
    targetId: listingId,
    summary: `Approved listing "${listing.title}"`,
  });

  return listing;
}

export async function rejectAdminListing(
  listingId: string,
  reason: string,
  actingAdminId?: string
) {
  assertValidObjectId(listingId, "listing");

  const existing = await Listing.findById(listingId).select("status");
  if (!existing) {
    throw new AdminError(404, "Listing not found");
  }
  if (existing.status === "deleted") {
    throw new AdminError(400, "Cannot moderate a deleted listing");
  }

  const listing = await Listing.findByIdAndUpdate(
    listingId,
    {
      $set: {
        isApproved: false,
        approvalStatus: "rejected",
        rejectionReason: reason,
      },
    },
    { returnDocument: "after", runValidators: true }
  )
    .populate("seller", "name email faculty department")
    .populate("category", "name");

  if (!listing) {
    throw new AdminError(404, "Listing not found");
  }

  await logAdminActivity({
    adminId: actingAdminId,
    action: "reject_listing",
    targetType: "listing",
    targetId: listingId,
    summary: `Rejected listing "${listing.title}"`,
    details: reason,
  });

  return listing;
}

export interface ListReportsParams {
  page: number;
  limit: number;
  search?: string | undefined;
  status?: ReportStatus | "all" | undefined;
  targetType?: ReportTargetType | "all" | undefined;
  reason?: ReportReason | "all" | undefined;
}

export async function listAdminReports(params: ListReportsParams) {
  const filter: Record<string, unknown> = {};

  if (params.status && params.status !== "all") {
    filter.status = params.status;
  }
  if (params.targetType && params.targetType !== "all") {
    filter.targetType = params.targetType;
  }
  if (params.reason && params.reason !== "all") {
    filter.reason = params.reason;
  }

  if (params.search) {
    const regex = new RegExp(escapeRegex(params.search), "i");
    const [matchingUsers, matchingListings] = await Promise.all([
      User.find({ $or: [{ name: regex }, { email: regex }] })
        .select("_id")
        .lean(),
      Listing.find({ $or: [{ title: regex }, { brand: regex }] })
        .select("_id")
        .lean(),
    ]);

    const userIds = matchingUsers.map((u) => u._id);
    const listingIds = matchingListings.map((l) => l._id);

    const searchOr: Record<string, unknown>[] = [
      { details: regex },
      { resolutionNotes: regex },
      { reason: regex },
    ];
    if (userIds.length > 0) {
      searchOr.push({ reporter: { $in: userIds } });
      searchOr.push({ targetType: "user", target: { $in: userIds } });
    }
    if (listingIds.length > 0) {
      searchOr.push({ targetType: "listing", target: { $in: listingIds } });
    }
    filter.$or = searchOr;
  }

  const skip = (params.page - 1) * params.limit;

  const [reports, total] = await Promise.all([
    Report.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(params.limit)
      .populate("reporter", "name email faculty")
      .populate("resolvedBy", "name email")
      .lean(),
    Report.countDocuments(filter),
  ]);

  const listingTargetIds = reports
    .filter((r) => r.targetType === "listing")
    .map((r) => r.target);
  const userTargetIds = reports
    .filter((r) => r.targetType === "user")
    .map((r) => r.target);

  const [targetListings, targetUsers] = await Promise.all([
    listingTargetIds.length > 0
      ? Listing.find({ _id: { $in: listingTargetIds } })
          .select("title price images approvalStatus status seller")
          .populate("seller", "name email isBlocked role")
          .lean()
      : Promise.resolve([]),
    userTargetIds.length > 0
      ? User.find({ _id: { $in: userTargetIds } })
          .select("name email faculty department isBlocked role")
          .lean()
      : Promise.resolve([]),
  ]);

  const listingMap = new Map(targetListings.map((l) => [l._id.toString(), l]));
  const userMap = new Map(targetUsers.map((u) => [u._id.toString(), u]));

  const enrichedReports = reports.map((report) => {
    const targetId = report.target.toString();
    const targetDetails =
      report.targetType === "listing"
        ? listingMap.get(targetId) ?? null
        : userMap.get(targetId) ?? null;

    return {
      ...report,
      targetDetails,
    };
  });

  return {
    reports: enrichedReports,
    total,
    page: params.page,
    limit: params.limit,
    totalPages: Math.max(1, Math.ceil(total / params.limit)),
  };
}

export async function resolveAdminReport(
  reportId: string,
  adminId: string,
  input: ResolveReportInput
) {
  assertValidObjectId(reportId, "report");

  const updateFields: Record<string, unknown> = {
    status: input.status,
  };

  if (input.resolutionNotes !== undefined) {
    updateFields.resolutionNotes = input.resolutionNotes;
  }
  const updateQuery: Record<string, unknown> = { $set: updateFields };
  if (input.status === "pending") {
    updateQuery.$unset = { resolvedBy: 1, resolvedAt: 1 };
  } else {
    updateFields.resolvedBy = adminId;
    updateFields.resolvedAt = new Date();
  }

  const report = await Report.findByIdAndUpdate(
    reportId,
    updateQuery,
    { returnDocument: "after", runValidators: true }
  )
    .populate("reporter", "name email faculty")
    .populate("resolvedBy", "name email");

  if (!report) {
    throw new AdminError(404, "Report not found");
  }

  await logAdminActivity({
    adminId,
    action: "update_report",
    targetType: "report",
    targetId: reportId,
    summary: `Updated report status to "${input.status}"`,
    details: input.resolutionNotes,
  });

  return report;
}

export async function listAdminCategories() {
  const [categories, counts] = await Promise.all([
    Category.find().sort({ name: 1 }).lean(),
    Listing.aggregate<{ _id: mongoose.Types.ObjectId; count: number }>([
      { $match: { status: { $ne: "deleted" } } },
      { $group: { _id: "$category", count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(
    counts
      .filter((row) => row._id != null)
      .map((row) => [row._id.toString(), row.count])
  );

  return categories.map((cat) => ({
    ...cat,
    _id: cat._id.toString(),
    listingCount: countMap.get(cat._id.toString()) ?? 0,
  }));
}

export async function createAdminCategory(
  input: CreateCategoryInput,
  actingAdminId?: string
) {
  const existing = await Category.findOne({
    name: new RegExp(`^${escapeRegex(input.name)}$`, "i"),
  });
  if (existing) {
    throw new AdminError(409, "A category with this name already exists");
  }

  const category = await Category.create({
    name: input.name,
    description: input.description,
    isActive: input.isActive ?? true,
  });

  await logAdminActivity({
    adminId: actingAdminId,
    action: "create_category",
    targetType: "category",
    targetId: category._id.toString(),
    summary: `Created category "${category.name}"`,
  });

  return {
    ...category.toObject(),
    _id: category._id.toString(),
    listingCount: 0,
  };
}

export async function updateAdminCategory(
  categoryId: string,
  input: UpdateCategoryInput,
  actingAdminId?: string
) {
  assertValidObjectId(categoryId, "category");

  if (input.name) {
    const duplicate = await Category.findOne({
      _id: { $ne: categoryId },
      name: new RegExp(`^${escapeRegex(input.name)}$`, "i"),
    });
    if (duplicate) {
      throw new AdminError(409, "Another category with this name already exists");
    }
  }

  const updateSet: Record<string, unknown> = {};
  if (input.name !== undefined) updateSet.name = input.name;
  if (input.description !== undefined) updateSet.description = input.description;
  if (input.isActive !== undefined) updateSet.isActive = input.isActive;

  const updated = await Category.findByIdAndUpdate(
    categoryId,
    { $set: updateSet },
    { returnDocument: "after", runValidators: true }
  ).lean();

  if (!updated) {
    throw new AdminError(404, "Category not found");
  }

  const listingCount = await Listing.countDocuments({
    category: categoryId,
    status: { $ne: "deleted" },
  });

  await logAdminActivity({
    adminId: actingAdminId,
    action: "update_category",
    targetType: "category",
    targetId: categoryId,
    summary: `Updated category "${updated.name}"`,
  });

  return {
    ...updated,
    _id: updated._id.toString(),
    listingCount,
  };
}

export async function deleteAdminCategory(categoryId: string, actingAdminId?: string) {
  assertValidObjectId(categoryId, "category");

  const linkedListings = await Listing.countDocuments({
    category: categoryId,
    status: { $ne: "deleted" },
  });
  if (linkedListings > 0) {
    throw new AdminError(
      400,
      `Cannot delete category with ${linkedListings} linked listing(s). Deactivate it instead.`
    );
  }

  const deleted = await Category.findByIdAndDelete(categoryId);
  if (!deleted) {
    throw new AdminError(404, "Category not found");
  }

  await logAdminActivity({
    adminId: actingAdminId,
    action: "delete_category",
    targetType: "category",
    targetId: categoryId,
    summary: `Deleted category "${deleted.name}"`,
  });

  return deleted;
}

export async function listAdminActivity(params: {
  page: number;
  limit: number;
  action?: AdminActionType | "all" | undefined;
}) {
  const filter: Record<string, unknown> = {};
  if (params.action && params.action !== "all") {
    filter.action = params.action;
  }

  const skip = (params.page - 1) * params.limit;

  const [activities, total] = await Promise.all([
    AdminActivity.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(params.limit)
      .populate("admin", "name email")
      .lean(),
    AdminActivity.countDocuments(filter),
  ]);

  return {
    activities,
    total,
    page: params.page,
    limit: params.limit,
    totalPages: Math.max(1, Math.ceil(total / params.limit)),
  };
}
