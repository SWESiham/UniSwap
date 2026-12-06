import { useEffect, useState } from "react";
import { History, RefreshCw } from "lucide-react";
import {
  getAdminActivityApi,
  type AdminActionType,
  type AdminActivityItem,
} from "../../services/admin.api";

const ACTION_LABELS: Record<AdminActionType, string> = {
  block_user: "User Blocked",
  unblock_user: "User Unblocked",
  approve_listing: "Listing Approved",
  reject_listing: "Listing Rejected",
  update_report: "Report Updated",
  create_category: "Category Created",
  update_category: "Category Updated",
  delete_category: "Category Deleted",
};

const ACTION_BADGE: Record<AdminActionType, string> = {
  block_user: "admin-badge admin-badge-danger",
  unblock_user: "admin-badge admin-badge-success",
  approve_listing: "admin-badge admin-badge-success",
  reject_listing: "admin-badge admin-badge-danger",
  update_report: "admin-badge admin-badge-info",
  create_category: "admin-badge admin-badge-info",
  update_category: "admin-badge admin-badge-warning",
  delete_category: "admin-badge admin-badge-muted",
};

export const AdminActivity = () => {
  const [activities, setActivities] = useState<AdminActivityItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [actionFilter, setActionFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    getAdminActivityApi({ page, limit: 15, action: actionFilter })
      .then((data) => {
        if (!active) return;
        setActivities(data.activities);
        setTotal(data.total);
        setTotalPages(data.totalPages);
        setError("");
      })
      .catch((err: any) => {
        if (!active) return;
        setError(
          err?.response?.data?.error ||
            err?.response?.data?.message ||
            "Failed to load admin activity log"
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, actionFilter, reloadTick]);

  const handleRefresh = () => {
    setLoading(true);
    setReloadTick((t) => t + 1);
  };

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h2>Admin Activity & Audit Log</h2>
          <p>Chronological record of moderation and administrative actions.</p>
        </div>
        <div className="admin-actions-row">
          <span className="admin-badge admin-badge-muted">{total} actions</span>
          <button className="admin-btn admin-btn-secondary" onClick={handleRefresh}>
            <RefreshCw size={15} />
            Refresh
          </button>
        </div>
      </div>

      {error && <div className="admin-alert admin-alert-error">{error}</div>}

      <div className="admin-card">
        <div className="admin-toolbar">
          <select
            className="admin-select"
            value={actionFilter}
            onChange={(e) => {
              setLoading(true);
              setPage(1);
              setActionFilter(e.target.value);
            }}
            aria-label="Filter by action type"
          >
            <option value="all">All Actions</option>
            <option value="approve_listing">Listing Approved</option>
            <option value="reject_listing">Listing Rejected</option>
            <option value="block_user">User Blocked</option>
            <option value="unblock_user">User Unblocked</option>
            <option value="update_report">Report Updated</option>
            <option value="create_category">Category Created</option>
            <option value="update_category">Category Updated</option>
            <option value="delete_category">Category Deleted</option>
          </select>
        </div>

        {loading ? (
          <div className="admin-empty">
            <div className="admin-spinner" style={{ margin: "0 auto 10px" }} />
            Loading activity log...
          </div>
        ) : activities.length === 0 ? (
          <div className="admin-empty">
            <History size={28} style={{ opacity: 0.5, marginBottom: "8px" }} />
            <div>No administrative actions recorded yet.</div>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Summary</th>
                  <th>Admin</th>
                  <th>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {activities.map((item) => (
                  <tr key={item._id}>
                    <td>
                      <span className={ACTION_BADGE[item.action]}>
                        {ACTION_LABELS[item.action]}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{item.summary}</div>
                      {item.details && (
                        <div style={{ fontSize: "12.5px", color: "#94a3b8", marginTop: "3px" }}>
                          {item.details}
                        </div>
                      )}
                    </td>
                    <td>
                      <div>{item.admin?.name || "Admin"}</div>
                      <div style={{ fontSize: "12px", color: "#94a3b8" }}>
                        {item.admin?.email || ""}
                      </div>
                    </td>
                    <td style={{ fontSize: "12.5px", color: "#94a3b8", whiteSpace: "nowrap" }}>
                      {new Date(item.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="admin-pagination">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="admin-actions-row">
            <button
              className="admin-btn admin-btn-sm admin-btn-secondary"
              disabled={page <= 1}
              onClick={() => {
                setLoading(true);
                setPage((p) => p - 1);
              }}
            >
              Previous
            </button>
            <button
              className="admin-btn admin-btn-sm admin-btn-secondary"
              disabled={page >= totalPages}
              onClick={() => {
                setLoading(true);
                setPage((p) => p + 1);
              }}
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
