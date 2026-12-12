import mongoose, { Schema, type Types } from "mongoose";

export interface IUnreadCount {
  user: Types.ObjectId;
  count: number;
}

export type ConversationKind = "offer" | "listing_inquiry";

export interface IConversation {
  _id: Types.ObjectId;
  participants: Types.ObjectId[];
  kind: ConversationKind;
  request?: Types.ObjectId;
  listing: Types.ObjectId;
  offer?: Types.ObjectId;
  lastMessageText?: string;
  lastMessageAt?: Date;
  unreadCounts: IUnreadCount[];
  createdAt: Date;
  updatedAt: Date;
}

const UnreadCountSchema = new Schema<IUnreadCount>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    count: { type: Number, default: 0, min: 0 },
  },
  { _id: false },
);

const ConversationSchema = new Schema<IConversation>(
  {
    participants: {
      type: [{ type: Schema.Types.ObjectId, ref: "User" }],
      validate: {
        validator: (v: Types.ObjectId[]) => v.length === 2,
        message: "Conversation must have exactly 2 participants",
      },
      index: true,
    },
    kind: {
      type: String,
      enum: ["offer", "listing_inquiry"],
      default: "offer",
      index: true,
    },
    request: { type: Schema.Types.ObjectId, ref: "Request" },
    listing: { type: Schema.Types.ObjectId, ref: "Listing", required: true },
    offer: {
      type: Schema.Types.ObjectId,
      ref: "Offer",
      unique: true,
      sparse: true,
    },
    lastMessageText: { type: String, trim: true, maxlength: 2000 },
    lastMessageAt: { type: Date },
    unreadCounts: { type: [UnreadCountSchema], default: [] },
  },
  { timestamps: true, collection: "conversations" },
);

ConversationSchema.index({ participants: 1, lastMessageAt: -1 });
ConversationSchema.index(
  { listing: 1, kind: 1, participants: 1 },
  { unique: true, partialFilterExpression: { kind: "listing_inquiry" } },
);

export default mongoose.model<IConversation>(
  "Conversation",
  ConversationSchema,
);