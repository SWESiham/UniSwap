import { useCallback, useEffect, useState } from "react";
import { Eye, Search, ShieldBan, ShieldCheck, X } from "lucide-react";
import {
  blockAdminUserApi,
  getAdminUserDetailsApi,
  getAdminUsersApi,
  unblockAdminUserApi,
  type AdminUser,
  type AdminUserDetailsResponse,
} from "../../services/admin.api";

export const UsersManagement = () => {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("all");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const [blockTarget, setBlockTarget] = useState<AdminUser | null>(null);
  const [blockReason, setBlockReason] = useState("");
  const [unblockTarget, setUnblockTarget] = useState<AdminUser | null>(null);
  const [modalError, setModalError] = useState("");

  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [selectedDetails, setSelectedDetails] = useState<AdminUserDetailsResponse | null>(null);

  const fetchUsers = useCallback(async () => {
    try {
      setError("");
      const data = await getAdminUsersApi({
        page,
        limit: 10,
        ...(search.trim() ? { search: search.trim() } : {}),
        role,
        status,
      });
      setUsers(data.users);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } catch (err: any) {
      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to load users"
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, role, status]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchUsers();
    }, 220);
    return () => clearTimeout(timer);
  }, [fetchUsers]);

  const handleOpenDetails = async (user: AdminUser) => {
    setDetailsModalOpen(true);
    setDetailsLoading(true);
    setSelectedDetails(null);
    try {
      const details = await getAdminUserDetailsApi(user._id);
      setSelectedDetails(details);
    } catch (err: any) {
      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to load user details"
      );
      setDetailsModalOpen(false);
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleConfirmBlock = async () => {
    if (!blockTarget) return;
    try {
      setActionLoadingId(blockTarget._id);
      setError("");
      setModalError("");
      setFeedback("");
      const res = await blockAdminUserApi(blockTarget._id, blockReason.trim() || undefined);
      setUsers((prev) =>
        prev.map((u) => (u._id === blockTarget._id ? { ...u, ...res.user } : u))
      );
      setSelectedDetails((prev) =>
        prev && prev.user._id === blockTarget._id
          ? { ...prev, user: { ...prev.user, ...res.user } }
          : prev
      );
      setFeedback(`${blockTarget.name} has been blocked.`);
      setBlockTarget(null);
      setBlockReason("");
    } catch (err: any) {
      setModalError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to block user"
      );
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleConfirmUnblock = async () => {
    if (!unblockTarget) return;
    try {
      setActionLoadingId(unblockTarget._id);
      setError("");
      setModalError("");
      setFeedback("");
      const res = await unblockAdminUserApi(unblockTarget._id);
      setUsers((prev) =>
        prev.map((u) => (u._id === unblockTarget._id ? { ...u, ...res.user } : u))
      );
      setSelectedDetails((prev) =>
        prev && prev.user._id === unblockTarget._id
          ? { ...prev, user: { ...prev.user, ...res.user } }
          : prev
      );
      setFeedback(`${unblockTarget.name} has been unblocked.`);
      setUnblockTarget(null);
    } catch (err: any) {
      setModalError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to unblock user"
      );
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h2>Users Management</h2>
          <p>Search university students, inspect account profiles, and enforce blocks.</p>
        </div>
        <span className="admin-badge admin-badge-muted">{total} users</span>
      </div>

      {error && <div className="admin-alert admin-alert-error">{error}</div>}
      {feedback && <div className="admin-alert admin-alert-success">{feedback}</div>}

      <div className="admin-card">
        <div className="admin-toolbar">
          <div className="admin-search-box">
            <Search size={16} className="admin-search-icon" />
            <input
              type="text"
              className="admin-input"
              placeholder="Search by name, email, faculty, or department..."
              value={search}
              onChange={(e) => {
                setLoading(true);
                setPage(1);
                setSearch(e.target.value);
              }}
            />
          </div>

          <select
            className="admin-select"
            value={role}
            onChange={(e) => {
              setLoading(true);
              setPage(1);
              setRole(e.target.value);
            }}
            aria-label="Filter by role"
          >
            <option value="all">All Roles</option>
            <option value="user">Students</option>
            <option value="admin">Admins</option>
          </select>

          <select
            className="admin-select"
            value={status}
            onChange={(e) => {
              setLoading(true);
              setPage(1);
              setStatus(e.target.value);
            }}
            aria-label="Filter by account status"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="blocked">Blocked</option>
          </select>
        </div>

        {loading ? (
          <div className="admin-empty">
            <div className="admin-spinner" style={{ margin: "0 auto 10px" }} />
            Loading users...
          </div>
        ) : users.length === 0 ? (
          <div className="admin-empty">No users match the current filters.</div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Faculty / Dept</th>
                  <th>Role</th>
                  <th>Listings</th>
                  <th>Status</th>
                  <th>Joined</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id}>
                    <td>
                      <strong>{u.name}</strong>
                      <div style={{ fontSize: "12px", color: "#94a3b8" }}>{u.email}</div>
                    </td>
                    <td>
                      {u.faculty || "—"}
                      {u.department ? (
                        <div style={{ fontSize: "12px", color: "#94a3b8" }}>{u.department}</div>
                      ) : null}
                    </td>
                    <td>
                      <span
                        className={`admin-badge ${
                          u.role === "admin" ? "admin-badge-info" : "admin-badge-muted"
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td>{u.listingsCount ?? 0}</td>
                    <td>
                      {u.isBlocked ? (
                        <span className="admin-badge admin-badge-danger">Blocked</span>
                      ) : (
                        <span className="admin-badge admin-badge-success">Active</span>
                      )}
                    </td>
                    <td style={{ color: "#94a3b8", fontSize: "12.5px" }}>
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td>
                      <div className="admin-actions-row">
                        <button
                          className="admin-btn admin-btn-sm admin-btn-secondary"
                          onClick={() => handleOpenDetails(u)}
                        >
                          <Eye size={14} />
                          View
                        </button>

                        {u.role === "admin" ? (
                          <span style={{ color: "#64748b", fontSize: "12px", alignSelf: "center" }}>
                            Protected
                          </span>
                        ) : u.isBlocked ? (
                          <button
                            className="admin-btn admin-btn-sm admin-btn-success"
                            disabled={actionLoadingId === u._id}
                            onClick={() => {
                              setModalError("");
                              setUnblockTarget(u);
                            }}
                          >
                            <ShieldCheck size={14} />
                            Unblock
                          </button>
                        ) : (
                          <button
                            className="admin-btn admin-btn-sm admin-btn-danger"
                            disabled={actionLoadingId === u._id}
                            onClick={() => {
                              setModalError("");
                              setBlockTarget(u);
                              setBlockReason("");
                            }}
                          >
                            <ShieldBan size={14} />
                            Block
                          </button>
                        )}
                      </div>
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

      {detailsModalOpen && (
        <div className="admin-modal-overlay" role="dialog" aria-modal="true">
          <div className="admin-modal" style={{ maxWidth: "600px" }}>
            <div className="admin-modal-header">
              <h3>User Profile Details</h3>
              <button
                className="admin-icon-btn"
                onClick={() => setDetailsModalOpen(false)}
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>

            {detailsLoading || !selectedDetails ? (
              <div className="admin-empty" style={{ padding: "24px" }}>
                <div className="admin-spinner" style={{ margin: "0 auto 10px" }} />
                Loading user profile...
              </div>
            ) : (
              <div>
                <div className="admin-details-grid">
                  <div>
                    <div style={{ color: "#94a3b8", fontSize: "12px" }}>Name</div>
                    <strong>{selectedDetails.user.name}</strong>
                  </div>
                  <div>
                    <div style={{ color: "#94a3b8", fontSize: "12px" }}>Email</div>
                    <span>{selectedDetails.user.email}</span>
                  </div>
                  <div>
                    <div style={{ color: "#94a3b8", fontSize: "12px" }}>Faculty / Department</div>
                    <span>
                      {selectedDetails.user.faculty || "—"}
                      {selectedDetails.user.department
                        ? ` · ${selectedDetails.user.department}`
                        : ""}
                    </span>
                  </div>
                  <div>
                    <div style={{ color: "#94a3b8", fontSize: "12px" }}>Status & Role</div>
                    <span>
                      {selectedDetails.user.role} ·{" "}
                      {selectedDetails.user.isBlocked ? "Blocked" : "Active"}
                    </span>
                  </div>
                  <div>
                    <div style={{ color: "#94a3b8", fontSize: "12px" }}>Listings / Reports</div>
                    <span>
                      {selectedDetails.user.listingsCount ?? 0} listings ·{" "}
                      {selectedDetails.user.reportsAgainstCount ?? 0} reports received
                    </span>
                  </div>
                  <div>
                    <div style={{ color: "#94a3b8", fontSize: "12px" }}>Joined</div>
                    <span>
                      {new Date(selectedDetails.user.createdAt).toLocaleString()}
                    </span>
                  </div>
                </div>

                <h4 style={{ margin: "0 0 10px", fontSize: "14px" }}>Recent Listings</h4>
                {selectedDetails.recentListings.length === 0 ? (
                  <p style={{ color: "#94a3b8", fontSize: "13px", margin: 0 }}>
                    No listings created by this user.
                  </p>
                ) : (
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Title</th>
                          <th>Price</th>
                          <th>Moderation</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedDetails.recentListings.map((item) => (
                          <tr key={item._id}>
                            <td>
                              {item.title}
                              <div style={{ fontSize: "11.5px", color: "#94a3b8" }}>
                                {item.category?.name || "Uncategorized"}
                              </div>
                            </td>
                            <td>{item.price} EGP</td>
                            <td style={{ textTransform: "capitalize" }}>
                              {item.approvalStatus}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            <div className="admin-modal-actions">
              {selectedDetails && selectedDetails.user.role !== "admin" && (
                selectedDetails.user.isBlocked ? (
                  <button
                    className="admin-btn admin-btn-success"
                    onClick={() => {
                      const target = selectedDetails.user;
                      setDetailsModalOpen(false);
                      setModalError("");
                      setUnblockTarget(target);
                    }}
                  >
                    <ShieldCheck size={15} />
                    Unblock User
                  </button>
                ) : (
                  <button
                    className="admin-btn admin-btn-danger"
                    onClick={() => {
                      const target = selectedDetails.user;
                      setDetailsModalOpen(false);
                      setModalError("");
                      setBlockTarget(target);
                      setBlockReason("");
                    }}
                  >
                    <ShieldBan size={15} />
                    Block User
                  </button>
                )
              )}
              <button
                className="admin-btn admin-btn-secondary"
                onClick={() => setDetailsModalOpen(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {blockTarget && (
        <div className="admin-modal-overlay" role="dialog" aria-modal="true">
          <div className="admin-modal">
            <div className="admin-modal-header">
              <h3>Block User Account</h3>
              <button
                className="admin-icon-btn"
                onClick={() => setBlockTarget(null)}
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>
            <p style={{ margin: "0 0 14px", color: "#cbd5e1", fontSize: "14px" }}>
              Blocking <strong>{blockTarget.name}</strong> ({blockTarget.email}) will
              immediately revoke active sessions and prevent login.
            </p>
            {modalError && <div className="admin-alert admin-alert-error">{modalError}</div>}
            <div className="admin-field">
              <label htmlFor="block-reason">Reason (optional)</label>
              <textarea
                id="block-reason"
                className="admin-textarea"
                placeholder="e.g., Repeated spam listings or policy violation"
                value={blockReason}
                onChange={(e) => setBlockReason(e.target.value)}
              />
            </div>
            <div className="admin-modal-actions">
              <button
                className="admin-btn admin-btn-secondary"
                onClick={() => setBlockTarget(null)}
              >
                Cancel
              </button>
              <button
                className="admin-btn admin-btn-danger"
                disabled={actionLoadingId === blockTarget._id}
                onClick={handleConfirmBlock}
              >
                Confirm Block
              </button>
            </div>
          </div>
        </div>
      )}

      {unblockTarget && (
        <div className="admin-modal-overlay" role="dialog" aria-modal="true">
          <div className="admin-modal">
            <div className="admin-modal-header">
              <h3>Unblock User Account</h3>
              <button
                className="admin-icon-btn"
                onClick={() => setUnblockTarget(null)}
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>
            <p style={{ margin: "0 0 14px", color: "#cbd5e1", fontSize: "14px" }}>
              Are you sure you want to restore marketplace access for{" "}
              <strong>{unblockTarget.name}</strong> ({unblockTarget.email})?
            </p>
            {modalError && <div className="admin-alert admin-alert-error">{modalError}</div>}
            <div className="admin-modal-actions">
              <button
                className="admin-btn admin-btn-secondary"
                onClick={() => setUnblockTarget(null)}
              >
                Cancel
              </button>
              <button
                className="admin-btn admin-btn-success"
                disabled={actionLoadingId === unblockTarget._id}
                onClick={handleConfirmUnblock}
              >
                Confirm Unblock
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
