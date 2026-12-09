import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  PackageCheck,
  Clock,
  Flag,
  CheckCircle2,
  RefreshCw,
  ArrowRight,
  History,
} from "lucide-react";
import {
  getAdminStatsApi,
  type AdminStatsResponse,
} from "../../services/admin.api";

export const AdminDashboard = () => {
  const [stats, setStats] = useState<AdminStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    getAdminStatsApi()
      .then((data) => {
        if (!active) return;
        setStats(data);
        setError("");
      })
      .catch((err: any) => {
        if (!active) return;
        setError(
          err?.response?.data?.error ||
            err?.response?.data?.message ||
            "Failed to load dashboard statistics"
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadTick]);

  const handleRefresh = () => {
    setLoading(true);
    setReloadTick((t) => t + 1);
  };

  if (loading) {
    return (
      <div className="admin-empty">
        <div className="admin-spinner" style={{ margin: "0 auto 12px" }} />
        <p>Loading platform metrics...</p>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="admin-card">
        <div className="admin-alert admin-alert-error">
          {error || "Unable to display statistics."}
        </div>
        <button className="admin-btn admin-btn-primary" onClick={handleRefresh}>
          <RefreshCw size={16} />
          Retry
        </button>
      </div>
    );
  }

  const { summary, weeklyTrends, categoryBreakdown, recentActivity } = stats;

  const maxTrendValue = Math.max(
    1,
    ...weeklyTrends.flatMap((d) => [d.users, d.listings, d.reports])
  );
  const maxCategoryCount = Math.max(
    1,
    ...categoryBreakdown.map((c) => c.listingCount)
  );

  const chartHeight = 180;
  const chartWidth = 560;
  const leftPad = 36;
  const rightPad = 16;
  const topPad = 16;
  const bottomPad = 28;
  const plotHeight = chartHeight - topPad - bottomPad;
  const groupWidth = (chartWidth - leftPad - rightPad) / Math.max(1, weeklyTrends.length);

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h2>Dashboard Overview</h2>
          <p>Real-time UniSwap moderation metrics, weekly trends, and recent actions.</p>
        </div>
        <button className="admin-btn admin-btn-secondary" onClick={handleRefresh}>
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      <div className="admin-kpi-grid">
        <div className="admin-card admin-kpi-card">
          <div className="admin-kpi-top">
            <span>Total Users</span>
            <div className="admin-kpi-icon">
              <Users size={18} />
            </div>
          </div>
          <div className="admin-kpi-value">{summary.totalUsers}</div>
          <div className="admin-kpi-sub">
            {summary.activeUsers} active · {summary.blockedUsers} blocked
          </div>
        </div>

        <div className="admin-card admin-kpi-card">
          <div className="admin-kpi-top">
            <span>Approved Listings</span>
            <div className="admin-kpi-icon">
              <PackageCheck size={18} />
            </div>
          </div>
          <div className="admin-kpi-value">{summary.approvedListings}</div>
          <div className="admin-kpi-sub">
            {summary.totalListings} total · {summary.rejectedListings} rejected
          </div>
        </div>

        <div className="admin-card admin-kpi-card">
          <div className="admin-kpi-top">
            <span>Pending Moderation</span>
            <div className="admin-kpi-icon">
              <Clock size={18} />
            </div>
          </div>
          <div className="admin-kpi-value">{summary.pendingListings}</div>
          <div className="admin-kpi-sub">
            <Link to="/admin/listings" style={{ color: "#9f99ff", textDecoration: "none" }}>
              Review queue →
            </Link>
          </div>
        </div>

        <div className="admin-card admin-kpi-card">
          <div className="admin-kpi-top">
            <span>Open Reports</span>
            <div className="admin-kpi-icon">
              <Flag size={18} />
            </div>
          </div>
          <div className="admin-kpi-value">{summary.pendingReports}</div>
          <div className="admin-kpi-sub">
            {summary.resolvedReports} resolved · {summary.totalReports} total
          </div>
        </div>

        <div className="admin-card admin-kpi-card">
          <div className="admin-kpi-top">
            <span>Categories & Sales</span>
            <div className="admin-kpi-icon">
              <CheckCircle2 size={18} />
            </div>
          </div>
          <div className="admin-kpi-value">{summary.totalCategories}</div>
          <div className="admin-kpi-sub">
            {summary.activeCategories} active · {summary.soldListings} sold items
          </div>
        </div>
      </div>

      <div className="admin-grid-2">
        <div className="admin-card">
          <h3 className="admin-section-title">7-Day Platform Activity</h3>
          <p className="admin-section-sub">
            Daily new user registrations, submitted listings, and reports
          </p>

          <div className="admin-chart-wrap">
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              width="100%"
              height="210"
              role="img"
              aria-label="7-day platform activity chart"
            >
              {[0, 0.5, 1].map((tick) => {
                const y = topPad + plotHeight * (1 - tick);
                const val = Math.round(maxTrendValue * tick);
                return (
                  <g key={tick}>
                    <line
                      x1={leftPad}
                      x2={chartWidth - rightPad}
                      y1={y}
                      y2={y}
                      stroke="rgba(255,255,255,0.08)"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={leftPad - 8}
                      y={y + 4}
                      textAnchor="end"
                      fill="#64748b"
                      fontSize="11"
                    >
                      {val}
                    </text>
                  </g>
                );
              })}

              {weeklyTrends.map((point, idx) => {
                const gx = leftPad + idx * groupWidth + groupWidth / 2;
                const barW = 11;
                const hUsers = (point.users / maxTrendValue) * plotHeight;
                const hListings = (point.listings / maxTrendValue) * plotHeight;
                const hReports = (point.reports / maxTrendValue) * plotHeight;

                return (
                  <g
                    key={point.date}
                    onMouseEnter={() => setHoveredDay(idx)}
                    onMouseLeave={() => setHoveredDay(null)}
                    style={{ cursor: "pointer" }}
                  >
                    {hoveredDay === idx && (
                      <rect
                        x={gx - 26}
                        y={topPad}
                        width={52}
                        height={plotHeight}
                        rx={6}
                        fill="rgba(255,255,255,0.04)"
                      />
                    )}
                    <rect
                      x={gx - 18}
                      y={topPad + plotHeight - hUsers}
                      width={barW}
                      height={Math.max(2, hUsers)}
                      rx={3}
                      fill="#7b73ff"
                    />
                    <rect
                      x={gx - 5}
                      y={topPad + plotHeight - hListings}
                      width={barW}
                      height={Math.max(2, hListings)}
                      rx={3}
                      fill="#38bdf8"
                    />
                    <rect
                      x={gx + 8}
                      y={topPad + plotHeight - hReports}
                      width={barW}
                      height={Math.max(2, hReports)}
                      rx={3}
                      fill="#f59e0b"
                    />
                    <text
                      x={gx}
                      y={chartHeight - 8}
                      textAnchor="middle"
                      fill="#94a3b8"
                      fontSize="11"
                    >
                      {point.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="admin-chart-legend">
            <span className="admin-legend-item">
              <span className="admin-dot" style={{ background: "#7b73ff" }} />
              Users
            </span>
            <span className="admin-legend-item">
              <span className="admin-dot" style={{ background: "#38bdf8" }} />
              Listings
            </span>
            <span className="admin-legend-item">
              <span className="admin-dot" style={{ background: "#f59e0b" }} />
              Reports
            </span>
            {hoveredDay !== null && weeklyTrends[hoveredDay] && (
              <span style={{ marginLeft: "auto", color: "#e2e8f0", fontWeight: 600 }}>
                {weeklyTrends[hoveredDay].date}: {weeklyTrends[hoveredDay].users}U ·{" "}
                {weeklyTrends[hoveredDay].listings}L · {weeklyTrends[hoveredDay].reports}R
              </span>
            )}
          </div>
        </div>

        <div className="admin-card">
          <h3 className="admin-section-title">Category Breakdown</h3>
          <p className="admin-section-sub">Listings distribution across campus categories</p>

          {categoryBreakdown.length === 0 ? (
            <div className="admin-empty">No categories created yet.</div>
          ) : (
            <div className="admin-category-bars">
              {categoryBreakdown.map((cat) => {
                const widthPct = Math.round((cat.listingCount / maxCategoryCount) * 100);
                return (
                  <div key={cat._id} className="admin-bar-row">
                    <div className="admin-bar-meta">
                      <span>
                        {cat.name}{" "}
                        {!cat.isActive && (
                          <span style={{ color: "#64748b", fontSize: "11px" }}>(inactive)</span>
                        )}
                      </span>
                      <span style={{ color: "#94a3b8" }}>
                        {cat.listingCount} items ({cat.pendingCount} pending)
                      </span>
                    </div>
                    <div className="admin-bar-track">
                      <div
                        className="admin-bar-fill"
                        style={{ width: `${cat.listingCount > 0 ? Math.max(6, widthPct) : 0}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="admin-grid-2">
        <div className="admin-card">
          <div className="admin-page-header" style={{ marginBottom: "14px" }}>
            <div>
              <h3 className="admin-section-title">Pending Listings Queue</h3>
              <p className="admin-section-sub" style={{ marginBottom: 0 }}>
                Latest student submissions awaiting approval
              </p>
            </div>
            <Link to="/admin/listings" className="admin-btn admin-btn-sm admin-btn-secondary">
              Moderate All <ArrowRight size={14} />
            </Link>
          </div>

          {recentActivity.pendingListings.length === 0 ? (
            <div className="admin-empty">No pending listings right now.</div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Seller</th>
                    <th>Price</th>
                  </tr>
                </thead>
                <tbody>
                  {recentActivity.pendingListings.map((item) => (
                    <tr key={item._id}>
                      <td>
                        <strong>{item.title}</strong>
                        <div style={{ fontSize: "12px", color: "#94a3b8" }}>
                          {item.category?.name || "Uncategorized"}
                        </div>
                      </td>
                      <td>{item.seller?.name || "Student"}</td>
                      <td>{item.price} EGP</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="admin-card">
          <div className="admin-page-header" style={{ marginBottom: "14px" }}>
            <div>
              <h3 className="admin-section-title">Open Safety Reports</h3>
              <p className="admin-section-sub" style={{ marginBottom: 0 }}>
                Most recent reports requiring review
              </p>
            </div>
            <Link to="/admin/reports" className="admin-btn admin-btn-sm admin-btn-secondary">
              Review Queue <ArrowRight size={14} />
            </Link>
          </div>

          {recentActivity.pendingReports.length === 0 ? (
            <div className="admin-empty">No open reports right now.</div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Reason</th>
                    <th>Type</th>
                    <th>Reporter</th>
                  </tr>
                </thead>
                <tbody>
                  {recentActivity.pendingReports.map((rep) => (
                    <tr key={rep._id}>
                      <td>
                        <span className="admin-badge admin-badge-warning">
                          {rep.reason.replaceAll("_", " ")}
                        </span>
                      </td>
                      <td style={{ textTransform: "capitalize" }}>{rep.targetType}</td>
                      <td>{rep.reporter?.name || "Student"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="admin-card">
        <div className="admin-page-header" style={{ marginBottom: "14px" }}>
          <div>
            <h3 className="admin-section-title">Recent Admin Actions</h3>
            <p className="admin-section-sub" style={{ marginBottom: 0 }}>
              Latest moderation and administration events recorded in MongoDB
            </p>
          </div>
          <Link to="/admin/activity" className="admin-btn admin-btn-sm admin-btn-secondary">
            <History size={14} />
            Full Log
          </Link>
        </div>

        {recentActivity.adminActions.length === 0 ? (
          <div className="admin-empty">
            No administrative actions recorded yet. Moderation decisions will appear here.
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Summary</th>
                  <th>Admin</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {recentActivity.adminActions.map((act) => (
                  <tr key={act._id}>
                    <td>
                      <span className="admin-badge admin-badge-info">
                        {act.action.replaceAll("_", " ")}
                      </span>
                    </td>
                    <td>{act.summary}</td>
                    <td>{act.admin?.name || "Admin"}</td>
                    <td style={{ fontSize: "12.5px", color: "#94a3b8", whiteSpace: "nowrap" }}>
                      {new Date(act.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
