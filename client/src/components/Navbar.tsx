import { useContext, useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Store, Search, Heart, Bell, MessageCircle,
  Plus, User, Settings, LogOut, Menu, X, ShieldCheck
} from "lucide-react";
import { AuthContext } from "../context/AuthContext";
import { api } from "../services/api";
import { getFavorites } from "../services/favorites.api";
import { getConversationSummary } from "../services/conversations.api";
import "./Navbar.css";

const NAV_LINKS = [
  { path: "/", label: "Home" },
  { path: "/browse", label: "Browse" },
  { path: "/requests", label: "Requests" },
  { path: "/about", label: "About" },
];

export const Navbar = () => {
  const { user, setUser, loading } = useContext(AuthContext);
  const navigate = useNavigate();
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [favoriteCount, setFavoriteCount] = useState(0);
  const [chatUnread, setChatUnread] = useState(0);
  const location = useLocation();

  const handleLogout = async () => {
    try {
      await api.post("/api/auth/logout");
    } catch {
      // Clear local session even if token already expired
    } finally {
      localStorage.removeItem("token");
      setUser(null);
      setIsUserMenuOpen(false);
      navigate("/");
    }
  };

  useEffect(() => {
    setIsSidebarOpen(false);
    setIsUserMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (isSidebarOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isSidebarOpen]);

  useEffect(() => {
    const loadChatUnread = async () => {
      if (!user) {
        setChatUnread(0);
        return;
      }
      try {
        const summary = await getConversationSummary();
        setChatUnread(summary.totalUnread ?? 0);
      } catch (error) {
        console.error("Failed to load chat unread count:", error);
      }
    };

    loadChatUnread();
    window.addEventListener("chat-unread-updated", loadChatUnread);
    return () => {
      window.removeEventListener("chat-unread-updated", loadChatUnread);
    };
  }, [user]);

  useEffect(() => {
    const loadFavoriteCount = async () => {
      try {
        const response = await getFavorites();
        const favorites = response.data;
        setFavoriteCount(Array.isArray(favorites) ? favorites.length : 0);
      } catch (error) {
        console.error("Failed to load favorite count:", error);
      }
    };

    loadFavoriteCount();
    window.addEventListener("favorites-updated", loadFavoriteCount);

    return () => {
      window.removeEventListener("favorites-updated", loadFavoriteCount);
    };
  }, []);

  if (loading) return <div className="loading-state">Loading...</div>;

  return (
    <>
      <div
        className={`sidebar-overlay ${isSidebarOpen ? "active" : ""}`}
        onClick={() => setIsSidebarOpen(false)}
        aria-hidden="true"
      />

      <nav className="navbar">
        <div className="navbar-brand">
          <button
            className="mobile-menu-btn"
            onClick={() => setIsSidebarOpen(true)}
            aria-expanded={isSidebarOpen}
            aria-label="Open menu"
          >
            <Menu size={24} color="white" />
          </button>

          <Link to="/" className="brand-logo-container">
            <div className="logo-icon">
              <Store size={22} color="black" />
            </div>
            <span className="brand-name">UniSwap</span>
          </Link>

           <div className="navbar-links">
          {NAV_LINKS.map((link) => (
            <Link key={link.path} to={link.path}>
              {link.label}
            </Link>
          ))}
        </div>
        </div>

       

        {/* <div className="navbar-search">
          <Search className="search-icon" size={18} />
          <input
            type="text"
            placeholder="Search for books, calculators..."
            className="search-input"
          />
        </div> */}

        <div className="navbar-actions">
          {/* <button className="action-btn hide-on-mobile" aria-label="Toggle Theme">
            <Moon size={18} />
          </button> */}

          <button className="action-btn badge-container hide-on-mobile">
            <Heart size={20} />
            <span className="badge">{favoriteCount}</span>
          </button>

          <button className="action-btn badge-container hide-on-mobile">
            <Bell size={20} />
            <span className="badge">0</span>
          </button>

          <Link to="/chat">
            <button className="action-btn badge-container">
              <MessageCircle size={20} />
              {chatUnread > 0 && <span className="badge">{chatUnread}</span>}
            </button>
          </Link>

          <Link to="/add-item">
            <button className="add-btn">
              <Plus size={18} />
              <span className="add-text">Add Item</span>
            </button>
          </Link>

          {user && user.name ? (
            <div className="user-menu-container">
              <div
                className="user-avatar"
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
              >
                {user.name.substring(0, 2).toUpperCase()}
              </div>

              {isUserMenuOpen && (
                <div className="dropdown-menu">
                  <div className="dropdown-header">
                    <strong>{user.name}</strong>
                  </div>
                  <div className="dropdown-section">
                    {user.role === "admin" && (
                      <Link to="/admin"><ShieldCheck size={16} /> Admin Dashboard</Link>
                    )}
                    <Link to="/profile"><User size={16} /> Profile</Link>
                    <Link to="/settings"><Settings size={16} /> Settings</Link>
                    <Link to="/notifications"><Bell size={16} /> Notifications</Link>
                  </div>
                  <div className="dropdown-section no-border">
                    <button type="button" className="logout-btn" onClick={handleLogout}><LogOut size={16} /> Log out</button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="credentials">
              <Link to="/login"><button className="login">Login</button></Link>
              <Link to="/register"><button className="sign-up">Sign Up</button></Link>
            </div>
          )}
        </div>
      </nav>

      <aside className={`sidebar ${isSidebarOpen ? "active" : ""}`}>
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <div className="logo-icon">
              <Store size={22} color="black" />
            </div>
            <span className="brand-name">UniSwap</span>
          </div>
          <button
            className="close-sidebar-btn"
            onClick={() => setIsSidebarOpen(false)}
            aria-label="Close menu"
          >
            <X size={24} color="white" />
          </button>
        </div>

        <div className="sidebar-content">
          <div className="sidebar-links">
            {NAV_LINKS.map((link) => (
              <Link key={link.path} to={link.path}>
                {link.label}
              </Link>
            ))}
          </div>

          <div className="sidebar-mobile-search">
            <Search className="search-icon" size={18} />
            <input type="text" placeholder="Search..." className="search-input" />
          </div>
        </div>
      </aside>
    </>
  );
};
