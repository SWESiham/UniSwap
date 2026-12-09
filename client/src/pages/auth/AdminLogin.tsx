import { useContext, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { AuthContext } from "../../context/AuthContext";
import { adminLoginApi } from "../../services/admin.api";
import "../admin/Admin.css";

export const AdminLogin = () => {
  const { user, setUser } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const sessionExpired = searchParams.get("expired") === "1";
  const rawFrom = (location.state as { from?: string } | null)?.from;
  const redirectTarget = rawFrom && rawFrom.startsWith("/admin") ? rawFrom : "/admin";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (user?.role === "admin") {
    return <Navigate to={redirectTarget} replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      setSubmitting(true);
      const res = await adminLoginApi(email.trim(), password);
      localStorage.setItem("token", res.token);
      setUser(res.user);
      navigate(redirectTarget, { replace: true });
    } catch (err: any) {
      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Admin authentication failed"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="admin-login-page">
      <div className="admin-login-card">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            marginBottom: "20px",
          }}
        >
          <div className="admin-brand-badge">
            <ShieldCheck size={22} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: "20px", fontWeight: 750 }}>
              Admin Portal Sign In
            </h1>
            <p style={{ margin: "2px 0 0", fontSize: "13px", color: "#94a3b8" }}>
              UniSwap Moderation & Platform Controls
            </p>
          </div>
        </div>

        {sessionExpired && !error && (
          <div className="admin-alert admin-alert-error">
            Your administrator session expired. Please sign in again.
          </div>
        )}
        {error && <div className="admin-alert admin-alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="admin-field">
            <label htmlFor="admin-email">Admin Email</label>
            <input
              id="admin-email"
              type="email"
              className="admin-input"
              placeholder="admin@uniswap.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="admin-field">
            <label htmlFor="admin-password">Password</label>
            <input
              id="admin-password"
              type="password"
              className="admin-input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="admin-btn admin-btn-primary"
            style={{ width: "100%", marginTop: "6px" }}
            disabled={submitting}
          >
            {submitting ? "Signing in..." : "Sign in to Admin Console"}
          </button>
        </form>

        <div style={{ marginTop: "18px", textAlign: "center", fontSize: "13px" }}>
          <Link to="/" style={{ color: "#94a3b8", textDecoration: "none" }}>
            ← Return to UniSwap Marketplace
          </Link>
        </div>
      </div>
    </div>
  );
};
