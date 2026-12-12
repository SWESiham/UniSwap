import { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AuthContext } from "../../context/AuthContext";
import {
  getConversation,
  getMessages,
  markConversationRead,
  postMessage,
} from "../../services/conversations.api";
import { getCurrentUserId, useChatSocket } from "../../hooks/useChatSocket";
import { extractApiError } from "../../utils";
import { getListingCover } from "../../utils/mediaUrl";
import type { ChatMessage, Conversation, Listing } from "../../types";
import "../requests/requests-shared.css";
import "./chat.css";

function senderId(sender: ChatMessage["sender"]) {
  return typeof sender === "object" ? sender._id : sender;
}

function listingImage(listing?: Listing | string) {
  if (!listing || typeof listing === "string") return undefined;
  return getListingCover(listing.images, listing._id);
}

export default function ChatThread() {
  const { conversationId } = useParams();
  const { user } = useContext(AuthContext);
  const { t, i18n } = useTranslation();
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const prevCountRef = useRef(0);

  const quickReplies = useMemo(
    () => [
      t("dev4.quickReply1"),
      t("dev4.quickReply2"),
      t("dev4.quickReply3"),
    ],
    [t],
  );

  const appendMessage = useCallback((message: ChatMessage) => {
    setMessages((prev) => {
      if (prev.some((m) => m._id === message._id)) return prev;
      return [...prev, message];
    });
  }, []);

  const { sendMessage } = useChatSocket({
    conversationId,
    onMessage: (message) => {
      if (message.conversation === conversationId) {
        appendMessage(message);
      }
      window.dispatchEvent(new CustomEvent("chat-unread-updated"));
    },
  });

  useEffect(() => {
    prevCountRef.current = 0;
  }, [conversationId]);

  useEffect(() => {
    if (!conversationId) return;
    let cancelled = false;

    const load = async () => {
      try {
        const [conv, msgData] = await Promise.all([
          getConversation(conversationId),
          getMessages(conversationId),
        ]);
        if (cancelled) return;
        setConversation(conv);
        setMessages(msgData.messages);
        await markConversationRead(conversationId);
        window.dispatchEvent(new CustomEvent("chat-unread-updated"));
      } catch (err) {
        if (!cancelled) {
          setError(
            extractApiError(err, t("dev4.loadChatError"), i18n.language as "en" | "ar"),
          );
        }
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [conversationId, t, i18n.language]);

  useEffect(() => {
    if (messages.length > prevCountRef.current) {
      bottomRef.current?.scrollIntoView({ behavior: "auto" });
    }
    prevCountRef.current = messages.length;
  }, [messages.length]);

  const listing =
    conversation && typeof conversation.listing === "object"
      ? conversation.listing
      : undefined;

  const handleSend = async (text: string) => {
    const body = text.trim();
    if (!body || !conversationId) return;
    setSending(true);
    setError("");
    try {
      try {
        const sent = await sendMessage(body);
        appendMessage(sent);
      } catch {
        const message = await postMessage(conversationId, body);
        appendMessage(message);
      }
      setDraft("");
    } catch (err) {
      setError(
        extractApiError(err, t("dev4.sendMessageError"), i18n.language as "en" | "ar"),
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="chat-thread-body">
      <div className="chat-thread-header">
        {listing?.title || t("dev4.chatThread")}
      </div>

      {listing && <ChatProductCard listing={listing} t={t} />}

      <div className="chat-safety-banner">{t("dev4.safetyBanner")}</div>

      <div className="chat-messages">
        {messages.map((message) => {
          const mine = user && senderId(message.sender) === getCurrentUserId(user);
          return (
            <ChatBubble key={message._id} className={`chat-message ${mine ? "mine" : "theirs"}`}>
              {message.body}
            </ChatBubble>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {error && <div className="dev4-error" style={{ margin: "0 16px" }}>{error}</div>}

      <div className="chat-quick-replies">
        {quickReplies.map((reply) => (
          <button key={reply} type="button" onClick={() => handleSend(reply)}>
            {reply}
          </button>
        ))}
      </div>

      <form
        className="chat-composer"
        onSubmit={(e) => {
          e.preventDefault();
          handleSend(draft);
        }}
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={t("dev4.messagePlaceholder")}
        />
        <button type="submit" disabled={sending || !draft.trim()}>
          {sending ? t("dev4.sending") : t("dev4.send")}
        </button>
      </form>
    </div>
  );
}

function ChatProductCard({
  listing,
  t,
}: {
  listing: Listing;
  t: (key: string, options?: Record<string, unknown>) => string;
}) {
  const img = listingImage(listing);
  const [imgFailed, setImgFailed] = useState(false);
  return (
    <Link to={`/product/${listing._id}`} className="chat-product-card chat-product-card-link">
      {img && !imgFailed ? (
        <img
          src={img}
          alt={listing.title}
          onError={() => setImgFailed(true)}
        />
      ) : (
        <div className="chat-product-card-fallback" aria-hidden />
      )}
      <div>
        <strong>{listing.title}</strong>
        <div style={{ fontSize: 13, color: "#647267" }}>
          {listing.price != null && t("dev4.budgetValue", { value: listing.price })}
        </div>
        <div style={{ fontSize: 12, color: "#41634b", marginTop: 4 }}>
          {t("dev4.viewListing")}
        </div>
      </div>
    </Link>
  );
}

function ChatBubble({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={className}>{children}</div>;
}