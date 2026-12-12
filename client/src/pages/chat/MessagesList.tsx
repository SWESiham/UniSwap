import { useContext, useEffect, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AuthContext } from "../../context/AuthContext";
import { getConversations } from "../../services/conversations.api";
import { extractApiError } from "../../utils";
import type { Conversation } from "../../types";
import { getCurrentUserId, useChatSocket } from "../../hooks/useChatSocket";
import "../requests/requests-shared.css";
import "./chat.css";

function otherParticipant(conversation: Conversation, userId?: string) {
  const other = conversation.participants.find((p) => getParticipantId(p) !== userId);
  if (typeof other === "object" && other?.name) return other.name;
  return "";
}

function getParticipantId(participant: Conversation["participants"][number]) {
  if (!participant) return "";
  return typeof participant === "object" ? participant._id : participant;
}

function listingTitle(conversation: Conversation) {
  if (conversation.listing && typeof conversation.listing === "object") {
    return conversation.listing.title ?? "";
  }
  return "";
}

export default function MessagesList() {
  const { user, loading: authLoading } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const { t, i18n } = useTranslation();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async (showSpinner = false) => {
    try {
      if (showSpinner) setLoading(true);
      const data = await getConversations();
      setConversations(data);
    } catch (err) {
      setError(
        extractApiError(err, t("dev4.loadChatsError"), i18n.language as "en" | "ar"),
      );
    } finally {
      if (showSpinner) setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/login", { replace: true });
      return;
    }
    if (user) load(true);
  }, [authLoading, user, navigate]);

  useChatSocket({
    onConversationUpdated: () => {
      if (user) load(false);
    },
  });

  const activeId = location.pathname.startsWith("/chat/")
    ? location.pathname.split("/")[2]
    : "";

  if (authLoading || loading) {
    return <div className="chat-page dev4-loading">{t("dev4.loading")}</div>;
  }

  return (
    <div className="chat-page">
      <div className="dev4-header" style={{ marginBottom: 16 }}>
        <div>
          <h1>{t("dev4.messagesTitle")}</h1>
          <p>{t("dev4.messagesSubtitle")}</p>
        </div>
      </div>

      {error && <div className="dev4-error">{error}</div>}

      <div className="chat-layout">
        <aside className="chat-sidebar">
          <div className="chat-sidebar-header">{t("dev4.inbox")}</div>
          <div className="chat-conversation-list">
            {conversations.length === 0 ? (
              <div className="dev4-empty">{t("dev4.noConversations")}</div>
            ) : (
              conversations.map((conversation) => (
                <Link
                  key={conversation._id}
                  to={`/chat/${conversation._id}`}
                  className={`chat-conversation-item ${activeId === conversation._id ? "active" : ""}`}
                >
                  <strong>
                    {otherParticipant(conversation, getCurrentUserId(user)) ||
                      listingTitle(conversation)}
                  </strong>
                  {listingTitle(conversation) && (
                    <div className="chat-conversation-listing">
                      {t("dev4.aboutListing", { title: listingTitle(conversation) })}
                    </div>
                  )}
                  <div className="chat-conversation-meta">
                    <span>
                      {conversation.lastMessageText || t("dev4.noMessagesYet")}
                    </span>
                    {(conversation.unreadCount ?? 0) > 0 && (
                      <span className="chat-unread-pill">{conversation.unreadCount}</span>
                    )}
                  </div>
                </Link>
              ))
            )}
          </div>
        </aside>

        <section className="chat-thread-panel">
          {activeId ? (
            <Outlet />
          ) : (
            <div className="dev4-empty" style={{ padding: 40 }}>
              {t("dev4.selectConversation")}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}