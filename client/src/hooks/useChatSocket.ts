import { useEffect, useRef } from "react";
import { io, type Socket } from "socket.io-client";
import type { ChatMessage } from "../types";

const socketBase =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "") ||
  "http://localhost:5000";

interface UseChatSocketOptions {
  conversationId?: string;
  onMessage?: (message: ChatMessage) => void;
  onConversationUpdated?: (payload: {
    conversationId: string;
    lastMessageText?: string;
    lastMessageAt?: string;
    unreadCount?: number;
  }) => void;
}

export function useChatSocket({
  conversationId,
  onMessage,
  onConversationUpdated,
}: UseChatSocketOptions) {
  const socketRef = useRef<Socket | null>(null);
  const onMessageRef = useRef(onMessage);
  const onConversationUpdatedRef = useRef(onConversationUpdated);

  onMessageRef.current = onMessage;
  onConversationUpdatedRef.current = onConversationUpdated;

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;

    const socket = io(socketBase, {
      auth: { token },
      transports: ["websocket", "polling"],
    });

    socketRef.current = socket;

    socket.on("message:new", (message: ChatMessage) => {
      onMessageRef.current?.(message);
    });

    socket.on("conversation:updated", (payload) => {
      onConversationUpdatedRef.current?.(payload);
      window.dispatchEvent(new CustomEvent("chat-unread-updated"));
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || !conversationId) return;

    const join = () => {
      socket.emit("conversation:join", { conversationId });
    };

    if (socket.connected) {
      join();
    } else {
      socket.on("connect", join);
    }

    return () => {
      socket.off("connect", join);
    };
  }, [conversationId]);

  const sendMessage = (body: string) =>
    new Promise<ChatMessage>((resolve, reject) => {
      const socket = socketRef.current;
      if (!socket || !conversationId) {
        reject(new Error("Not connected"));
        return;
      }

      socket.emit(
        "message:send",
        { conversationId, body },
        (response: { message?: ChatMessage; error?: string }) => {
          if (response?.error) {
            reject(new Error(response.error));
            return;
          }
          if (response?.message) {
            resolve(response.message);
          } else {
            reject(new Error("Failed to send message"));
          }
        },
      );
    });

  return { sendMessage };
}

export function getCurrentUserId(user: { id?: string; _id?: string } | null) {
  if (!user) return "";
  return user.id || user._id || "";
}