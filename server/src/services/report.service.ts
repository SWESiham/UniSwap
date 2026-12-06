import mongoose from "mongoose";
import Report from "../models/Report";
import Listing from "../models/Listing";
import User from "../models/User";
import type { CreateReportInput } from "../validators/report.validator";
import { AdminError } from "./admin.service";

export async function createReportService(reporterId: string, input: CreateReportInput) {
  if (!mongoose.isObjectIdOrHexString(input.target)) {
    throw new AdminError(400, "Invalid target ID");
  }

  if (input.targetType === "listing") {
    const listing = await Listing.findById(input.target).select("_id seller status");
    if (!listing || listing.status === "deleted") {
      throw new AdminError(404, "Target listing not found");
    }
    if (listing.seller.toString() === reporterId) {
      throw new AdminError(400, "You cannot report your own listing");
    }
  } else {
    if (input.target === reporterId) {
      throw new AdminError(400, "You cannot report your own account");
    }
    const user = await User.findById(input.target).select("_id");
    if (!user) {
      throw new AdminError(404, "Target user not found");
    }
  }

  const existingPending = await Report.findOne({
    reporter: reporterId,
    targetType: input.targetType,
    target: input.target,
    status: "pending",
  });

  if (existingPending) {
    throw new AdminError(409, "You already have a pending report for this target");
  }

  const report = await Report.create({
    reporter: reporterId,
    targetType: input.targetType,
    target: input.target,
    reason: input.reason,
    ...(input.details !== undefined ? { details: input.details } : {}),
    status: "pending",
  });

  return report;
}
