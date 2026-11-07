import mongoose, { Schema } from "mongoose";

export interface IConversation {
  participants: mongoose.Types.ObjectId[];
  listing?: mongoose.Types.ObjectId;
  request?: mongoose.Types.ObjectId;
  lastMessage?: {
    text: string;
    sender: mongoose.Types.ObjectId;
    createdAt: Date;
  };
  unread: Map<string, number>;
}

const ConversationSchema: Schema = new Schema(
  {
    participants: [
      { type: Schema.Types.ObjectId, ref: "User", required: true },
    ],
    listing: { type: Schema.Types.ObjectId, ref: "Listing" },
    request: { type: Schema.Types.ObjectId, ref: "Request" },
    lastMessage: {
      text: { type: String },
      sender: { type: Schema.Types.ObjectId, ref: "User" },
      createdAt: { type: Date },
    },
    unread: { type: Map, of: Number, default: {} },
  },
  { timestamps: true },
);

ConversationSchema.index({ participants: 1, updatedAt: -1 });

export default mongoose.model<IConversation>(
  "Conversation",
  ConversationSchema,
);
