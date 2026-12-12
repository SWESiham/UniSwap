import mongoose from "mongoose";
import type { Server } from "socket.io";
import Conversation, { type IConversation } from "../models/Conversation";
import Listing from "../models/Listing";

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

export function emitConversationUpdatedToParticipants(
  io: Server,
  conversation: IConversation,
) {
  const conversationId = conversation._id.toString();
  for (const participantId of conversation.participants) {
    const pid = participantId.toString();
    io.to(`user:${pid}`).emit("conversation:updated", {
      conversationId,
      lastMessageText: conversation.lastMessageText,
      lastMessageAt: conversation.lastMessageAt,
      unreadCount: getUnreadForUser(conversation, pid),
    });
  }
}

/** Bump unread for one participant when a chat starts without a user-written message yet. */
export async function notifyConversationPreview(
  conversationId: string,
  recipientId: string,
  preview: string,
  io?: Server,
) {
  const conversation = await Conversation.findById(conversationId);
  if (!conversation) return null;

  conversation.lastMessageText = preview;
  conversation.lastMessageAt = new Date();

  const participantIds = conversation.participants.map((p) => p.toString());
  ensureUnreadCounts(conversation, participantIds);

  for (const entry of conversation.unreadCounts) {
    if (entry.user.toString() === recipientId) {
      entry.count += 1;
    }
  }

  await conversation.save();
  if (io) {
    emitConversationUpdatedToParticipants(io, conversation);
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
    kind: "offer",
    request: requestId,
    listing: listingId,
    offer: offerId,
    unreadCounts: participants.map((user) => ({ user, count: 0 })),
  });

  return conversation;
}

export async function findOrCreateListingInquiryConversation(
  listingId: string,
  buyerId: string,
) {
  if (!mongoose.isValidObjectId(listingId)) {
    throw { status: 400, message: "Invalid listing ID" };
  }
  if (!mongoose.isValidObjectId(buyerId)) {
    throw { status: 400, message: "Invalid user ID" };
  }

  const listing = await Listing.findById(listingId);
  if (!listing) {
    throw { status: 404, message: "Listing not found" };
  }
  if (listing.approvalStatus !== "approved" || listing.status !== "active" || listing.isSold) {
    throw { status: 400, message: "Listing is not available for contact" };
  }

  const sellerId = listing.seller.toString();
  if (sellerId === buyerId) {
    throw { status: 400, message: "You cannot contact yourself about your own listing" };
  }

  const buyerObjectId = new mongoose.Types.ObjectId(buyerId);
  const sellerObjectId = new mongoose.Types.ObjectId(sellerId);
  const participants = [buyerObjectId, sellerObjectId].sort((a, b) =>
    a.toString().localeCompare(b.toString()),
  );

  const existing = await Conversation.findOne({
    listing: listingId,
    kind: "listing_inquiry",
    participants: { $all: participants },
  });

  if (existing) {
    return { conversation: existing, created: false as const };
  }

  try {
    const conversation = await Conversation.create({
      participants,
      kind: "listing_inquiry",
      listing: listingId,
      unreadCounts: participants.map((user) => ({ user, count: 0 })),
    });
    return { conversation, created: true as const };
  } catch (err: any) {
    if (err?.code === 11000) {
      const retry = await Conversation.findOne({
        listing: listingId,
        kind: "listing_inquiry",
        participants: { $all: participants },
      });
      if (retry) return { conversation: retry, created: false as const };
    }
    throw err;
  }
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