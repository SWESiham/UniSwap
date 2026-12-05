import { Router } from "express";
import { requireAuth } from "../middlewares/auth.middleware";
import { requireRole } from "../middlewares/role.middleware";
import {
  approveListing,
  blockUser,
  createCategory,
  deleteCategory,
  getActivity,
  getCategories,
  getListings,
  getReports,
  getStats,
  getUserDetails,
  getUsers,
  rejectListing,
  unblockUser,
  updateCategory,
  updateReportStatus,
} from "../controllers/admin.controller";

const adminRouter = Router();

// Every /admin endpoint requires a valid JWT and role === "admin"
adminRouter.use(requireAuth, requireRole("admin"));

// Dashboard stats & activity audit log
adminRouter.get("/stats", getStats);
adminRouter.get("/activity", getActivity);

// User management
adminRouter.get("/users", getUsers);
adminRouter.get("/users/:id", getUserDetails);
adminRouter.patch("/users/:id/block", blockUser);
adminRouter.patch("/users/:id/unblock", unblockUser);

// Listings moderation
adminRouter.get("/listings", getListings);
adminRouter.patch("/listings/:id/approve", approveListing);
adminRouter.patch("/listings/:id/reject", rejectListing);

// Reports management
adminRouter.get("/reports", getReports);
adminRouter.patch("/reports/:id", updateReportStatus);

// Category management
adminRouter.get("/categories", getCategories);
adminRouter.post("/categories", createCategory);
adminRouter.patch("/categories/:id", updateCategory);
adminRouter.delete("/categories/:id", deleteCategory);

export default adminRouter;
