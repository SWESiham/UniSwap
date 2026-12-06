import mongoose, { Schema, Types } from "mongoose";

export type ReportTargetType = "listing" | "user";
export type ReportReason =
  | "prohibited_item"
  | "spam_scam"
  | "inappropriate_content"
  | "fake_account"
  | "other";
export type ReportStatus = "pending" | "reviewed" | "action_taken" | "dismissed";

export interface IReport {
  reporter: Types.ObjectId;
  targetType: ReportTargetType;
  target: Types.ObjectId;
  reason: ReportReason;
  details?: string;
  status: ReportStatus;
  resolutionNotes?: string;
  resolvedBy?: Types.ObjectId;
  resolvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const reportSchema = new Schema<IReport>(
  {
    reporter: { type: Schema.Types.ObjectId, ref: "User", required: true },
    targetType: {
      type: String,
      enum: ["listing", "user"],
      required: true,
    },
    target: { type: Schema.Types.ObjectId, required: true },
    reason: {
      type: String,
      enum: [
        "prohibited_item",
        "spam_scam",
        "inappropriate_content",
        "fake_account",
        "other",
      ],
      required: true,
    },
    details: { type: String, trim: true, maxlength: 1000 },
    status: {
      type: String,
      enum: ["pending", "reviewed", "action_taken", "dismissed"],
      default: "pending",
    },
    resolutionNotes: { type: String, trim: true, maxlength: 1000 },
    resolvedBy: { type: Schema.Types.ObjectId, ref: "User" },
    resolvedAt: { type: Date },
  },
  { timestamps: true }
);

reportSchema.index({ status: 1, createdAt: -1 });
reportSchema.index({ targetType: 1, target: 1 });

export default mongoose.model<IReport>("Report", reportSchema);
