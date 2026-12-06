import { useContext } from "react";
import { Link, Navigate, Outlet, useLocation } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import { AuthContext } from "../context/AuthContext";
import "../pages/admin/Admin.css";

export const AdminRoute = () => {
  const { user, loading } = useContext(AuthContext);
  const location = useLocation();

  if (loading) {
    return (
      <div className="admin-guard-screen">
        <div className="admin-spinner" />
        <p>Verifying administrator session...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/admin/login" state={{ from: location.pathname }} replace />;
  }

  if (user.role !== "admin") {
    return (
      <div className="admin-guard-screen">
        <div className="admin-guard-card">
          <div className="admin-guard-icon">
            <ShieldAlert size={32} />
          </div>
          <h2>Administrator Access Required</h2>
          <p>
            Your account does not have admin privileges to view the moderation
            dashboard.
          </p>
          <div className="admin-guard-actions">
            <Link to="/" className="admin-btn admin-btn-secondary">
              Back to Marketplace
            </Link>
            <Link to="/admin/login" className="admin-btn admin-btn-primary">
              Sign in as Admin
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <Outlet />;
};
