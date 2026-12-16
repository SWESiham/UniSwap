import { useEffect, useRef } from "react";
import { io, type Socket } from "socket.io-client";
import type { ChatMessage } from "../types";

const apiBase =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "") || "";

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

    const socket = io(apiBase || window.location.origin, {
      auth: { token },
      autoConnect: false,
    });

    socketRef.current = socket;

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  const sendMessage = async (body: string): Promise<ChatMessage> => {
    if (!conversationId) {
      throw new Error("No conversation selected");
    }

    const token = localStorage.getItem("token");
    const res = await fetch(
      `${apiBase}/api/conversations/${conversationId}/messages`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ body }),
      },
    );

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || data.message || "Failed to send message");
    }

    const newMessage: ChatMessage = data.message || data;

    onMessageRef.current?.(newMessage);
    onConversationUpdatedRef.current?.({
      conversationId,
      lastMessageText: body,
      lastMessageAt: new Date().toISOString(),
    });

    return newMessage;
  };

  return { sendMessage };
}

export function getCurrentUserId(user: { id?: string; _id?: string } | null) {
  if (!user) return "";
  return user.id || user._id || "";
}