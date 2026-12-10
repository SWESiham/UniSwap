import mongoose from "mongoose";
import Message from "../models/Message";
import {
  assertConversationParticipant,
  touchConversationLastMessage,
  getUnreadForUser,
} from "./conversation.service";
import type { Server } from "socket.io";

export async function listMessagesService(
  conversationId: string,
  userId: string,
  page = 1,
  limit = 30,
) {
  await assertConversationParticipant(conversationId, userId);

  const safeLimit = Math.min(Math.max(limit, 1), 50);
  const safePage = Math.max(page, 1);
  const skip = (safePage - 1) * safeLimit;

  const [messages, total] = await Promise.all([
    Message.find({ conversation: conversationId })
      .populate("sender", "name")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit),
    Message.countDocuments({ conversation: conversationId }),
  ]);

  return {
    messages: messages.reverse(),
    total,
    page: safePage,
    limit: safeLimit,
  };
}

export async function sendMessageService(
  conversationId: string,
  senderId: string,
  body: string,
  io?: Server,
) {
  await assertConversationParticipant(conversationId, senderId);

  const message = await Message.create({
    conversation: conversationId,
    sender: senderId,
    body,
    readBy: [new mongoose.Types.ObjectId(senderId)],
  });

  const populated = await message.populate("sender", "name");

  const updatedConversation = await touchConversationLastMessage(
    conversationId,
    senderId,
    body,
  );

  if (io && updatedConversation) {
    const room = `conversation:${conversationId}`;
    io.to(room).emit("message:new", populated);

    for (const participantId of updatedConversation.participants) {
      const pid = participantId.toString();
      io.to(`user:${pid}`).emit("conversation:updated", {
        conversationId,
        lastMessageText: body,
        lastMessageAt: updatedConversation.lastMessageAt,
        unreadCount: getUnreadForUser(updatedConversation, pid),
      });
    }
  }

  return populated;
}