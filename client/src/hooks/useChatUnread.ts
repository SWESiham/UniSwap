import { useCallback, useContext, useEffect, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { AuthContext } from "../context/AuthContext";
import { getConversationSummary } from "../services/conversations.api";

const socketBase =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "") ||
  "http://localhost:5000";

function formatBadgeCount(count: number): string {
  if (count > 99) return "99+";
  return String(count);
}

/** Navbar unread total — polls summary + listens globally for new chat activity. */
export function useChatUnread() {
  const { user } = useContext(AuthContext);
  const [totalUnread, setTotalUnread] = useState(0);

  const refresh = useCallback(async () => {
    if (!user) {
      setTotalUnread(0);
      return;
    }
    try {
      const summary = await getConversationSummary();
      setTotalUnread(summary.totalUnread ?? 0);
    } catch {
      // keep last known count
    }
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    const onCustom = () => {
      refresh();
    };
    window.addEventListener("chat-unread-updated", onCustom);
    const onFocus = () => refresh();
    window.addEventListener("focus", onFocus);
    const onVisibility = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.removeEventListener("chat-unread-updated", onCustom);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [refresh]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!user || !token) return;

    let socket: Socket | null = io(socketBase, {
      auth: { token },
      transports: ["websocket", "polling"],
    });

    socket.on("conversation:updated", () => {
      refresh();
      window.dispatchEvent(new CustomEvent("chat-unread-updated"));
    });

    return () => {
      socket?.disconnect();
      socket = null;
    };
  }, [user, refresh]);

  return {
    totalUnread,
    badgeLabel: formatBadgeCount(totalUnread),
    showBadge: totalUnread > 0,
  };
}