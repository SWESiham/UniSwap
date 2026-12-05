import mongoose, { Schema, Types } from "mongoose";

export type AdminActionType =
  | "block_user"
  | "unblock_user"
  | "approve_listing"
  | "reject_listing"
  | "update_report"
  | "create_category"
  | "update_category"
  | "delete_category";

export type AdminActionTargetType = "user" | "listing" | "report" | "category";

export interface IAdminActivity {
  admin: Types.ObjectId;
  action: AdminActionType;
  targetType: AdminActionTargetType;
  targetId: Types.ObjectId;
  summary: string;
  details?: string;
  createdAt: Date;
  updatedAt: Date;
}

const adminActivitySchema = new Schema<IAdminActivity>(
  {
    admin: { type: Schema.Types.ObjectId, ref: "User", required: true },
    action: {
      type: String,
      enum: [
        "block_user",
        "unblock_user",
        "approve_listing",
        "reject_listing",
        "update_report",
        "create_category",
        "update_category",
        "delete_category",
      ],
      required: true,
    },
    targetType: {
      type: String,
      enum: ["user", "listing", "report", "category"],
      required: true,
    },
    targetId: { type: Schema.Types.ObjectId, required: true },
    summary: { type: String, required: true, trim: true, maxlength: 300 },
    details: { type: String, trim: true, maxlength: 1000 },
  },
  { timestamps: true }
);

adminActivitySchema.index({ createdAt: -1 });
adminActivitySchema.index({ action: 1, createdAt: -1 });

export default mongoose.model<IAdminActivity>("AdminActivity", adminActivitySchema);
