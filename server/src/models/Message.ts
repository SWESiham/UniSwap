import mongoose, { Schema } from "mongoose";

export interface IMessage {
  conversation: mongoose.Types.ObjectId;
  sender: mongoose.Types.ObjectId;
  text?: string;
  image?: string;
  readAt?: Date;
}

const MessageSchema: Schema = new Schema(
  {
    conversation: {
      type: Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
    },
    sender: { type: Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, trim: true },
    image: { type: String },
    readAt: { type: Date },
  },
  { timestamps: true },
);

MessageSchema.index({ conversation: 1, createdAt: 1 });

export default mongoose.model<IMessage>("Message", MessageSchema);
