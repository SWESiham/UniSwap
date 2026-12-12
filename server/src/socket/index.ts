import type { Server as HttpServer } from "http";
import mongoose from "mongoose";
import { Server } from "socket.io";
import { verifyToken } from "../utils/jwt";
import {
  assertConversationParticipant,
  markConversationRead,
  emitConversationUpdatedToParticipants,
} from "../services/conversation.service";
import { sendMessageService } from "../services/message.service";
import { createMessageSchema } from "../validators/message.validator";

let io: Server | undefined;

export function getSocketServer() {
  return io;
}

export function initSocket(httpServer: HttpServer) {
  const origin =
    process.env.CLIENT_URL ||
    "http://localhost:5173";

  io = new Server(httpServer, {
    cors: {
      origin: [origin, "http://localhost:3000", "http://127.0.0.1:5173"],
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token as string | undefined;
      if (!token) {
        return next(new Error("Authentication required"));
      }

      const payload = verifyToken(token);
      if (
        typeof payload === "string" ||
        !payload.sub ||
        !mongoose.isObjectIdOrHexString(payload.sub)
      ) {
        return next(new Error("Invalid token"));
      }

      socket.data.userId = payload.sub;
      next();
    } catch {
      next(new Error("Invalid or expired token"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.data.userId as string;
    socket.join(`user:${userId}`);

    socket.on("conversation:join", async ({ conversationId }) => {
      try {
        if (typeof conversationId !== "string") return;
        await assertConversationParticipant(conversationId, userId);
        socket.join(`conversation:${conversationId}`);
        const conversation = await markConversationRead(conversationId, userId);
        if (conversation && io) {
          emitConversationUpdatedToParticipants(io, conversation);
        }
      } catch {
        // ignore invalid join attempts
      }
    });

    socket.on("message:send", async (payload, ack) => {
      try {
        const parsed = createMessageSchema.safeParse({
          body: payload?.body,
        });
        const conversationId = payload?.conversationId;
        if (!parsed.success || typeof conversationId !== "string") {
          if (typeof ack === "function") {
            ack({ error: parsed.error?.issues[0]?.message ?? "Invalid message" });
          }
          return;
        }

        const message = await sendMessageService(
          conversationId,
          userId,
          parsed.data.body,
          io,
        );

        if (typeof ack === "function") {
          ack({ message });
        }
      } catch (err: any) {
        if (typeof ack === "function") {
          ack({ error: err.message || "Failed to send message" });
        }
      }
    });

    socket.on("disconnect", () => {
      socket.leave(`user:${userId}`);
    });
  });

  return io;
}