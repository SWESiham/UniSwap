import { api } from "./api";
import type { ChatMessage, Conversation } from "../types";

export async function getConversations() {
  const res = await api.get<{ conversations: Conversation[] }>(
    "/api/conversations",
  );
  return res.data.conversations;
}

export async function getConversationSummary() {
  const res = await api.get<{ totalUnread: number }>(
    "/api/conversations/summary",
  );
  return res.data;
}

export async function getConversation(id: string) {
  const res = await api.get<{ conversation: Conversation }>(
    `/api/conversations/${id}`,
  );
  return res.data.conversation;
}

export async function getMessages(
  conversationId: string,
  params?: { page?: number; limit?: number },
) {
  const res = await api.get<{
    messages: ChatMessage[];
    total: number;
    page: number;
    limit: number;
  }>(`/api/conversations/${conversationId}/messages`, { params });
  return res.data;
}

export async function postMessage(conversationId: string, body: string) {
  const res = await api.post<{ message: ChatMessage }>(
    `/api/conversations/${conversationId}/messages`,
    { body },
  );
  return res.data.message;
}

export async function markConversationRead(conversationId: string) {
  await api.patch(`/api/conversations/${conversationId}/read`);
}