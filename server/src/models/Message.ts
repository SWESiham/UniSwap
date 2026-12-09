import mongoose, { Schema, type Types } from "mongoose";

export type MessageType = "text" | "listing" | "image" | "system";

export interface IMessage {
  conversation: Types.ObjectId;
  sender: Types.ObjectId;
  type: MessageType;
  text?: string;
  listing?: Types.ObjectId;
  image?: string;
  readBy: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const MessageSchema = new Schema<IMessage>(
  {
    conversation: {
      type: Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
      index: true,
    },
    sender: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: {
      type: String,
      enum: ["text", "listing", "image", "system"],
      default: "text",
    },
    text: { type: String, trim: true, maxlength: 2000 },
    listing: { type: Schema.Types.ObjectId, ref: "Listing" },
    image: { type: String },
    readBy: [{ type: Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true, collection: "messages" },
);

MessageSchema.index({ conversation: 1, createdAt: -1 });

export default mongoose.model<IMessage>("Message", MessageSchema);
