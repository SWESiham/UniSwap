import mongoose, { Schema, type Types } from "mongoose";

export type OfferStatus = "pending" | "accepted" | "declined" | "cancelled";

export interface IOffer {
  request: Types.ObjectId;
  offerer: Types.ObjectId;
  requester: Types.ObjectId;
  listing: Types.ObjectId;
  conversation?: Types.ObjectId;
  message?: string;
  status: OfferStatus;
  createdAt: Date;
  updatedAt: Date;
}

const OfferSchema = new Schema<IOffer>(
  {
    request: {
      type: Schema.Types.ObjectId,
      ref: "Request",
      required: true,
      index: true,
    },
    offerer: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    requester: { type: Schema.Types.ObjectId, ref: "User", required: true },
    listing: { type: Schema.Types.ObjectId, ref: "Listing", required: true },
    conversation: { type: Schema.Types.ObjectId, ref: "Conversation" },
    message: { type: String, trim: true, maxlength: 500 },
    status: {
      type: String,
      enum: ["pending", "accepted", "declined", "cancelled"],
      default: "pending",
    },
  },
  { timestamps: true, collection: "offers" },
);

OfferSchema.index({ request: 1, offerer: 1, listing: 1 }, { unique: true });

export default mongoose.model<IOffer>("Offer", OfferSchema);