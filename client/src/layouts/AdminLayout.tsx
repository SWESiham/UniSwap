import { useContext, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  PackageCheck,
  Flag,
  FolderKanban,
  History,
  Store,
  LogOut,
  Menu,
  X,
  ShieldCheck,
} from "lucide-react";
import { AuthContext } from "../context/AuthContext";
import { api } from "../services/api";
import "../pages/admin/Admin.css";

const ADMIN_NAV = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/listings", label: "Listings Moderation", icon: PackageCheck, end: false },
  { to: "/admin/users", label: "Users Management", icon: Users, end: false },
  { to: "/admin/reports", label: "Reports Queue", icon: Flag, end: false },
  { to: "/admin/categories", label: "Categories", icon: FolderKanban, end: false },
  { to: "/admin/activity", label: "Recent Activity", icon: History, end: false },
];

export const AdminLayout = () => {
  const { user, setUser } = useContext(AuthContext);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const onExpired = () => {
      setUser(null);
      navigate("/admin/login?expired=1", { replace: true });
    };
    window.addEventListener("admin-session-expired", onExpired);
    return () => window.removeEventListener("admin-session-expired", onExpired);
  }, [navigate, setUser]);

  const handleLogout = async () => {
    try {
      await api.post("/api/auth/logout");
    } catch {
      // Clear local session even if token already expired
    } finally {
      localStorage.removeItem("token");
      setUser(null);
      navigate("/admin/login");
    }
  };

  return (
    <div className="admin-shell">
      {sidebarOpen && (
        <div
          className="admin-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`admin-sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="admin-sidebar-header">
          <Link to="/admin" className="admin-brand" onClick={() => setSidebarOpen(false)}>
            <div className="admin-brand-badge">
              <ShieldCheck size={20} />
            </div>
            <div>
              <span className="admin-brand-title">UniSwap</span>
              <span className="admin-brand-sub">Admin Console</span>
            </div>
          </Link>
          <button
            className="admin-icon-btn admin-mobile-only"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="admin-nav">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `admin-nav-link ${isActive ? "active" : ""}`
                }
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="admin-sidebar-footer">
          <Link to="/" className="admin-nav-link">
            <Store size={18} />
            <span>Back to Marketplace</span>
          </Link>
          <button type="button" className="admin-nav-link admin-logout-link" onClick={handleLogout}>
            <LogOut size={18} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              className="admin-icon-btn admin-mobile-only"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
            >
              <Menu size={20} />
            </button>
            <div>
              <span className="admin-topbar-eyebrow">Campus Marketplace Moderation</span>
              <h1 className="admin-topbar-heading">Administration Portal</h1>
            </div>
          </div>

          <div className="admin-topbar-right">
            <div className="admin-profile-pill">
              <div className="admin-avatar">
                {(user?.name || "AD").slice(0, 2).toUpperCase()}
              </div>
              <div className="admin-profile-meta">
                <span className="admin-profile-name">{user?.name || "Admin"}</span>
                <span className="admin-profile-role">Administrator</span>
              </div>
            </div>
          </div>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
