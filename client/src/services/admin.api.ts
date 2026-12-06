import { api } from "./api";

let adminInterceptorRegistered = false;
if (!adminInterceptorRegistered) {
  adminInterceptorRegistered = true;
  api.interceptors.response.use(
    (response) => response,
    (error) => {
      const url = String(error?.config?.url ?? "");
      if (
        error?.response?.status === 401 &&
        (url.includes("/api/admin") || url.includes("/admin/"))
      ) {
        localStorage.removeItem("token");
        window.dispatchEvent(new CustomEvent("admin-session-expired"));
      }
      return Promise.reject(error);
    }
  );
}

export interface AdminSummary {
  totalUsers: number;
  activeUsers: number;
  blockedUsers: number;
  adminUsers: number;
  totalListings: number;
  pendingListings: number;
  approvedListings: number;
  rejectedListings: number;
  soldListings: number;
  totalReports: number;
  pendingReports: number;
  resolvedReports: number;
  totalCategories: number;
  activeCategories: number;
}

export interface WeeklyTrendPoint {
  date: string;
  label: string;
  users: number;
  listings: number;
  reports: number;
}

export interface CategoryBreakdownItem {
  _id: string;
  name: string;
  isActive: boolean;
  listingCount: number;
  approvedCount: number;
  pendingCount: number;
}

export interface AdminUser {
  _id: string;
  name: string;
  email: string;
  faculty?: string;
  department?: string;
  role: "user" | "admin";
  isBlocked: boolean;
  listingsCount?: number;
  reportsAgainstCount?: number;
  reportsFiledCount?: number;
  createdAt: string;
  updatedAt?: string;
}

export interface AdminUserDetailsResponse {
  user: AdminUser;
  recentListings: Array<{
    _id: string;
    title: string;
    price: number;
    approvalStatus: "pending" | "approved" | "rejected";
    status: "active" | "sold" | "deleted";
    isApproved: boolean;
    isSold: boolean;
    createdAt: string;
    category?: { _id: string; name?: string } | null;
  }>;
}

export interface AdminListing {
  _id: string;
  title: string;
  description: string;
  brand?: string;
  price: number;
  condition: string;
  faculty?: string;
  department?: string;
  images: string[];
  isApproved: boolean;
  approvalStatus: "pending" | "approved" | "rejected";
  rejectionReason?: string;
  status: "active" | "sold" | "deleted";
  type: "sell" | "exchange" | "both";
  isSold: boolean;
  pSpot?: string;
  pContact?: string;
  exWith?: string;
  seller?: {
    _id: string;
    name?: string;
    email?: string;
    faculty?: string;
    department?: string;
    isBlocked?: boolean;
  } | null;
  category?: {
    _id: string;
    name?: string;
    isActive?: boolean;
  } | null;
  createdAt: string;
}

export type ReportStatus = "pending" | "reviewed" | "action_taken" | "dismissed";
export type ReportReason =
  | "prohibited_item"
  | "spam_scam"
  | "inappropriate_content"
  | "fake_account"
  | "other";

export interface AdminReport {
  _id: string;
  reporter?: {
    _id: string;
    name?: string;
    email?: string;
    faculty?: string;
  } | null;
  targetType: "listing" | "user";
  target: string;
  targetDetails?: {
    _id: string;
    title?: string;
    price?: number;
    images?: string[];
    approvalStatus?: string;
    status?: string;
    name?: string;
    email?: string;
    faculty?: string;
    isBlocked?: boolean;
    seller?: { _id: string; name?: string; email?: string; isBlocked?: boolean; role?: "user" | "admin" };
  } | null;
  reason: ReportReason;
  details?: string;
  status: ReportStatus;
  resolutionNotes?: string;
  resolvedBy?: { _id: string; name?: string; email?: string } | null;
  resolvedAt?: string;
  createdAt: string;
}

export interface AdminCategory {
  _id: string;
  name: string;
  description: string;
  isActive: boolean;
  listingCount: number;
}

export type AdminActionType =
  | "block_user"
  | "unblock_user"
  | "approve_listing"
  | "reject_listing"
  | "update_report"
  | "create_category"
  | "update_category"
  | "delete_category";

export interface AdminActivityItem {
  _id: string;
  admin?: { _id: string; name?: string; email?: string } | null;
  action: AdminActionType;
  targetType: "user" | "listing" | "report" | "category";
  targetId: string;
  summary: string;
  details?: string;
  createdAt: string;
}

export interface AdminStatsResponse {
  summary: AdminSummary;
  weeklyTrends: WeeklyTrendPoint[];
  categoryBreakdown: CategoryBreakdownItem[];
  recentActivity: {
    pendingListings: AdminListing[];
    pendingReports: AdminReport[];
    adminActions: AdminActivityItem[];
  };
}

export const adminLoginApi = async (email: string, password: string) => {
  const res = await api.post("/api/auth/admin/login", { email, password });
  return res.data as {
    message: string;
    token: string;
    user: { id: string; name: string; email: string; role: "user" | "admin" };
  };
};

export const getAdminStatsApi = async () => {
  const res = await api.get<AdminStatsResponse>("/api/admin/stats");
  return res.data;
};

export const getAdminActivityApi = async (params: {
  page?: number;
  limit?: number;
  action?: string;
}) => {
  const res = await api.get<{
    activities: AdminActivityItem[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }>("/api/admin/activity", { params });
  return res.data;
};

export const getAdminUsersApi = async (params: {
  page?: number;
  limit?: number;
  search?: string;
  role?: string;
  status?: string;
  faculty?: string;
}) => {
  const res = await api.get<{
    users: AdminUser[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }>("/api/admin/users", { params });
  return res.data;
};

export const getAdminUserDetailsApi = async (id: string) => {
  const res = await api.get<AdminUserDetailsResponse>(`/api/admin/users/${id}`);
  return res.data;
};

export const blockAdminUserApi = async (id: string, reason?: string) => {
  const res = await api.patch(`/api/admin/users/${id}/block`, reason ? { reason } : {});
  return res.data as { message: string; user: AdminUser };
};

export const unblockAdminUserApi = async (id: string) => {
  const res = await api.patch(`/api/admin/users/${id}/unblock`);
  return res.data as { message: string; user: AdminUser };
};

export const getAdminListingsApi = async (params: {
  page?: number;
  limit?: number;
  search?: string;
  approvalStatus?: string;
  status?: string;
  category?: string;
}) => {
  const res = await api.get<{
    listings: AdminListing[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }>("/api/admin/listings", { params });
  return res.data;
};

export const approveAdminListingApi = async (id: string) => {
  const res = await api.patch(`/api/admin/listings/${id}/approve`);
  return res.data as { message: string; listing: AdminListing };
};

export const rejectAdminListingApi = async (id: string, reason: string) => {
  const res = await api.patch(`/api/admin/listings/${id}/reject`, { reason });
  return res.data as { message: string; listing: AdminListing };
};

export const getAdminReportsApi = async (params: {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  targetType?: string;
  reason?: string;
}) => {
  const res = await api.get<{
    reports: AdminReport[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }>("/api/admin/reports", { params });
  return res.data;
};

export const updateAdminReportApi = async (
  id: string,
  payload: { status: ReportStatus; resolutionNotes?: string }
) => {
  const res = await api.patch(`/api/admin/reports/${id}`, payload);
  return res.data as { message: string; report: AdminReport };
};

export const getAdminCategoriesApi = async () => {
  const res = await api.get<{ categories: AdminCategory[] }>("/api/admin/categories");
  return res.data;
};

export const createAdminCategoryApi = async (payload: {
  name: string;
  description: string;
  isActive?: boolean;
}) => {
  const res = await api.post("/api/admin/categories", payload);
  return res.data as { message: string; category: AdminCategory };
};

export const updateAdminCategoryApi = async (
  id: string,
  payload: { name?: string; description?: string; isActive?: boolean }
) => {
  const res = await api.patch(`/api/admin/categories/${id}`, payload);
  return res.data as { message: string; category: AdminCategory };
};

export const deleteAdminCategoryApi = async (id: string) => {
  const res = await api.delete(`/api/admin/categories/${id}`);
  return res.data as { message: string };
};

export const resolveMediaUrl = (path?: string): string => {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://") || path.startsWith("data:")) {
    return path;
  }
  const base = (import.meta.env.VITE_API_BASE_URL || "http://localhost:5000").replace(/\/$/, "");
  if (path.startsWith("/")) {
    return `${base}${path}`;
  }
  return `${base}/uploads/${path}`;
};
