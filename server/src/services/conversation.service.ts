import mongoose from "mongoose";
import Conversation, { type IConversation } from "../models/Conversation";

function ensureUnreadCounts(
  conversation: IConversation,
  participantIds: string[],
) {
  for (const pid of participantIds) {
    const existing = conversation.unreadCounts.find(
      (u) => u.user.toString() === pid,
    );
    if (!existing) {
      conversation.unreadCounts.push({
        user: new mongoose.Types.ObjectId(pid),
        count: 0,
      });
    }
  }
}

export function getUnreadForUser(
  conversation: IConversation,
  userId: string,
): number {
  const entry = conversation.unreadCounts.find(
    (u) => u.user.toString() === userId,
  );
  return entry?.count ?? 0;
}

export async function assertConversationParticipant(
  conversationId: string,
  userId: string,
) {
  if (!mongoose.isValidObjectId(conversationId)) {
    throw { status: 400, message: "Invalid conversation ID" };
  }

  const conversation = await Conversation.findById(conversationId);
  if (!conversation) {
    throw { status: 404, message: "Conversation not found" };
  }

  const isParticipant = conversation.participants.some(
    (p) => p.toString() === userId,
  );
  if (!isParticipant) {
    throw { status: 403, message: "Not a participant in this conversation" };
  }

  return conversation;
}

export async function createConversationForOffer(params: {
  requestId: string;
  listingId: string;
  offerId: string;
  requesterId: string;
  offererId: string;
}) {
  const { requestId, listingId, offerId, requesterId, offererId } = params;

  const participants = [
    new mongoose.Types.ObjectId(requesterId),
    new mongoose.Types.ObjectId(offererId),
  ];

  const conversation = await Conversation.create({
    participants,
    request: requestId,
    listing: listingId,
    offer: offerId,
    unreadCounts: participants.map((user) => ({ user, count: 0 })),
  });

  return conversation;
}

export async function listConversationsForUser(userId: string) {
  const conversations = await Conversation.find({
    participants: userId,
  })
    .populate("participants", "name")
    .populate("request", "title status")
    .populate({
      path: "listing",
      select: "title price images category",
      populate: { path: "category", select: "name" },
    })
    .populate("offer", "status")
    .sort({ lastMessageAt: -1, updatedAt: -1 });

  return conversations.map((c) => {
    const doc = c.toObject();
    return {
      ...doc,
      unreadCount: getUnreadForUser(c, userId),
    };
  });
}

export async function getConversationSummary(userId: string) {
  const conversations = await Conversation.find({ participants: userId });
  const totalUnread = conversations.reduce(
    (sum, c) => sum + getUnreadForUser(c, userId),
    0,
  );
  return { totalUnread };
}

export async function getConversationById(conversationId: string, userId: string) {
  const conversation = await assertConversationParticipant(
    conversationId,
    userId,
  );

  return Conversation.findById(conversation._id)
    .populate("participants", "name university faculty")
    .populate("request", "title status budget user")
    .populate({
      path: "listing",
      select: "title price images condition category seller",
      populate: { path: "category", select: "name" },
    })
    .populate("offer", "status message");
}

export async function touchConversationLastMessage(
  conversationId: string,
  senderId: string,
  body: string,
) {
  const conversation = await Conversation.findById(conversationId);
  if (!conversation) return null;

  conversation.lastMessageText = body;
  conversation.lastMessageAt = new Date();

  const participantIds = conversation.participants.map((p) => p.toString());
  ensureUnreadCounts(conversation, participantIds);

  for (const entry of conversation.unreadCounts) {
    if (entry.user.toString() !== senderId) {
      entry.count += 1;
    }
  }

  await conversation.save();
  return conversation;
}

export async function markConversationRead(
  conversationId: string,
  userId: string,
) {
  const conversation = await assertConversationParticipant(
    conversationId,
    userId,
  );

  ensureUnreadCounts(
    conversation,
    conversation.participants.map((p) => p.toString()),
  );

  for (const entry of conversation.unreadCounts) {
    if (entry.user.toString() === userId) {
      entry.count = 0;
    }
  }

  await conversation.save();
  return conversation;
}