import type { Response } from "express";
import type { AuthRequest } from "../middlewares/auth.middleware";
import {
  listConversationsForUser,
  getConversationSummary,
  getConversationById,
  markConversationRead,
  emitConversationUpdatedToParticipants,
} from "../services/conversation.service";
import {
  listMessagesService,
  sendMessageService,
} from "../services/message.service";
import { createMessageSchema } from "../validators/message.validator";
import { getSocketServer } from "../socket";

export const listConversations = async (req: AuthRequest, res: Response) => {
  try {
    const conversations = await listConversationsForUser(req.user!.id);
    return res.status(200).json({ conversations });
  } catch (err: any) {
    return res.status(err.status || 500).json({
      error: err.message || "Error fetching conversations",
    });
  }
};

export const getConversationsSummary = async (
  req: AuthRequest,
  res: Response,
) => {
  try {
    const summary = await getConversationSummary(req.user!.id);
    return res.status(200).json(summary);
  } catch (err: any) {
    return res.status(err.status || 500).json({
      error: err.message || "Error fetching conversation summary",
    });
  }
};

export const getConversation = async (req: AuthRequest, res: Response) => {
  try {
    const conversation = await getConversationById(
      req.params.id as string,
      req.user!.id,
    );
    if (!conversation) {
      return res.status(404).json({ error: "Conversation not found" });
    }
    return res.status(200).json({ conversation });
  } catch (err: any) {
    return res.status(err.status || 500).json({
      error: err.message || "Error fetching conversation",
    });
  }
};

export const listMessages = async (req: AuthRequest, res: Response) => {
  try {
    const page =
      typeof req.query.page === "string" ? parseInt(req.query.page, 10) : 1;
    const limit =
      typeof req.query.limit === "string" ? parseInt(req.query.limit, 10) : 30;

    const result = await listMessagesService(
      req.params.id as string,
      req.user!.id,
      Number.isNaN(page) ? 1 : page,
      Number.isNaN(limit) ? 30 : limit,
    );

    return res.status(200).json(result);
  } catch (err: any) {
    return res.status(err.status || 500).json({
      error: err.message || "Error fetching messages",
    });
  }
};

export const postMessage = async (req: AuthRequest, res: Response) => {
  const parsed = createMessageSchema.safeParse(req.body);
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? "Invalid message";
    return res.status(400).json({ error: msg, message: msg });
  }

  try {
    const message = await sendMessageService(
      req.params.id as string,
      req.user!.id,
      parsed.data.body,
      getSocketServer(),
    );
    return res.status(201).json({ message });
  } catch (err: any) {
    return res.status(err.status || 500).json({
      error: err.message || "Error sending message",
    });
  }
};

export const readConversation = async (req: AuthRequest, res: Response) => {
  try {
    const conversation = await markConversationRead(
      req.params.id as string,
      req.user!.id,
    );
    const io = getSocketServer();
    if (io && conversation) {
      emitConversationUpdatedToParticipants(io, conversation);
    }
    return res.status(200).json({ conversation });
  } catch (err: any) {
    return res.status(err.status || 500).json({
      error: err.message || "Error marking conversation read",
    });
  }
};