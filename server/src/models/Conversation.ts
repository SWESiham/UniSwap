import mongoose, { Schema, type Types } from "mongoose";

export type ConversationSource = "listing" | "request";

export interface ILastMessage {
  text: string;
  sender: Types.ObjectId;
  createdAt: Date;
}

export interface IConversation {
  participants: [Types.ObjectId, Types.ObjectId];
  source: ConversationSource;
  request?: Types.ObjectId;
  listing?: Types.ObjectId;
  lastMessage?: ILastMessage;
  unread: Map<string, number>;
  createdAt: Date;
  updatedAt: Date;
}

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
    source: {
      type: String,
      enum: ["listing", "request"],
      required: true,
    },
    request: { type: Schema.Types.ObjectId, ref: "Request" },
    listing: { type: Schema.Types.ObjectId, ref: "Listing" },
    lastMessage: {
      text: { type: String },
      sender: { type: Schema.Types.ObjectId, ref: "User" },
      createdAt: { type: Date },
    },
    unread: {
      type: Map,
      of: Number,
      default: () => new Map(),
    },
  },
  { timestamps: true, collection: "conversations" },
);

ConversationSchema.index(
  { participants: 1, source: 1, listing: 1, request: 1 },
  { unique: true },
);

export default mongoose.model<IConversation>(
  "Conversation",
  ConversationSchema,
);
