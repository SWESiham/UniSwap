import mongoose, { Schema, type Types } from "mongoose";

export type RequestStatus = "open" | "fulfilled" | "closed";

export interface IRequest {
  user: Types.ObjectId;
  title: string;
  description: string;
  category: Types.ObjectId;
  budget?: number;
  images?: string[];
  faculty?: string;
  department?: string;
  conditionPreference?: string;
  status: RequestStatus;
  offersCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const RequestSchema = new Schema<IRequest>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 120,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 2000,
    },
    category: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
      index: true,
    },
    budget: { type: Number, min: 0 },
    images: [{ type: String }],
    faculty: { type: String, trim: true, maxlength: 100 },
    department: { type: String, trim: true, maxlength: 100 },
    conditionPreference: { type: String, trim: true, maxlength: 80 },
    status: {
      type: String,
      enum: ["open", "fulfilled", "closed"],
      default: "open",
      index: true,
    },
    offersCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true, collection: "requests" },
);

RequestSchema.index({ status: 1, createdAt: -1 });
RequestSchema.index({ title: "text", description: "text" });

export default mongoose.model<IRequest>("Request", RequestSchema);