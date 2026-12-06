import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Eye, Search, ShieldBan, X, XCircle } from "lucide-react";
import {
  blockAdminUserApi,
  getAdminReportsApi,
  rejectAdminListingApi,
  updateAdminReportApi,
  type AdminReport,
  type ReportStatus,
} from "../../services/admin.api";

const REASON_LABELS: Record<string, string> = {
  prohibited_item: "Prohibited Item",
  spam_scam: "Spam / Scam",
  inappropriate_content: "Inappropriate Content",
  fake_account: "Fake Account",
  other: "Other",
};

const STATUS_BADGE: Record<ReportStatus, string> = {
  pending: "admin-badge admin-badge-warning",
  reviewed: "admin-badge admin-badge-info",
  action_taken: "admin-badge admin-badge-success",
  dismissed: "admin-badge admin-badge-muted",
};

export const ReportsManagement = () => {
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [reasonFilter, setReasonFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const [activeReport, setActiveReport] = useState<AdminReport | null>(null);
  const [nextStatus, setNextStatus] = useState<ReportStatus>("reviewed");
  const [resolutionNotes, setResolutionNotes] = useState("");
  const [detailsReport, setDetailsReport] = useState<AdminReport | null>(null);
  const [modalError, setModalError] = useState("");
  const [confirmAction, setConfirmAction] = useState<{
    type: "reject_listing" | "block_user";
    report: AdminReport;
  } | null>(null);

  const fetchReports = useCallback(async () => {
    try {
      setError("");
      const data = await getAdminReportsApi({
        page,
        limit: 10,
        ...(search.trim() ? { search: search.trim() } : {}),
        status: statusFilter,
        targetType: typeFilter,
        reason: reasonFilter,
      });
      setReports(data.reports);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } catch (err: any) {
      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to load reports"
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, typeFilter, reasonFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchReports();
    }, 220);
    return () => clearTimeout(timer);
  }, [fetchReports]);

  const openResolveModal = (report: AdminReport, presetStatus?: ReportStatus) => {
    setModalError("");
    setActiveReport(report);
    setNextStatus(presetStatus ?? (report.status === "pending" ? "reviewed" : report.status));
    setResolutionNotes(report.resolutionNotes || "");
  };

  const handleMarkReviewed = async (report: AdminReport) => {
    try {
      setBusyId(report._id);
      setError("");
      setFeedback("");
      await updateAdminReportApi(report._id, { status: "reviewed" });
      setFeedback("Report marked as reviewed.");
      void fetchReports();
    } catch (err: any) {
      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to mark report as reviewed"
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveResolution = async () => {
    if (!activeReport) return;
    try {
      setBusyId(activeReport._id);
      setError("");
      setModalError("");
      setFeedback("");
      await updateAdminReportApi(activeReport._id, {
        status: nextStatus,
        ...(resolutionNotes.trim() ? { resolutionNotes: resolutionNotes.trim() } : {}),
      });
      setFeedback("Report status updated.");
      setActiveReport(null);
      void fetchReports();
    } catch (err: any) {
      setModalError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to update report"
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleQuickBlockUser = async (report: AdminReport) => {
    const targetUserId =
      report.targetType === "user"
        ? report.target
        : report.targetDetails?.seller?._id;
    if (!targetUserId) return;

    try {
      setBusyId(report._id);
      setError("");
      setModalError("");
      setFeedback("");
      await blockAdminUserApi(targetUserId, `Blocked due to report: ${report.reason}`);
      await updateAdminReportApi(report._id, {
        status: "action_taken",
        resolutionNotes: "Target user account blocked by admin.",
      });
      setFeedback("User blocked and report marked as action taken.");
      setConfirmAction(null);
      void fetchReports();
    } catch (err: any) {
      setModalError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to block reported user"
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleQuickRejectListing = async (report: AdminReport) => {
    if (report.targetType !== "listing") return;
    try {
      setBusyId(report._id);
      setError("");
      setModalError("");
      setFeedback("");
      await rejectAdminListingApi(
        report.target,
        `Removed following safety report (${REASON_LABELS[report.reason] ?? report.reason})`
      );
      await updateAdminReportApi(report._id, {
        status: "action_taken",
        resolutionNotes: "Reported listing rejected and removed from marketplace.",
      });
      setFeedback("Listing rejected and report marked as action taken.");
      setConfirmAction(null);
      void fetchReports();
    } catch (err: any) {
      setModalError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to reject reported listing"
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h2>Reports Management</h2>
          <p>Investigate student safety reports and record moderation decisions.</p>
        </div>
        <span className="admin-badge admin-badge-muted">{total} reports</span>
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
              placeholder="Search reports by target, reporter, reason, or notes..."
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
            value={statusFilter}
            onChange={(e) => {
              setLoading(true);
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            aria-label="Filter reports by status"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="reviewed">Reviewed</option>
            <option value="action_taken">Action Taken</option>
            <option value="dismissed">Dismissed</option>
          </select>

          <select
            className="admin-select"
            value={typeFilter}
            onChange={(e) => {
              setLoading(true);
              setPage(1);
              setTypeFilter(e.target.value);
            }}
            aria-label="Filter reports by target type"
          >
            <option value="all">All Targets</option>
            <option value="listing">Listing Reports</option>
            <option value="user">User Reports</option>
          </select>

          <select
            className="admin-select"
            value={reasonFilter}
            onChange={(e) => {
              setLoading(true);
              setPage(1);
              setReasonFilter(e.target.value);
            }}
            aria-label="Filter reports by reason"
          >
            <option value="all">All Reasons</option>
            <option value="prohibited_item">Prohibited Item</option>
            <option value="spam_scam">Spam / Scam</option>
            <option value="inappropriate_content">Inappropriate Content</option>
            <option value="fake_account">Fake Account</option>
            <option value="other">Other</option>
          </select>
        </div>

        {loading ? (
          <div className="admin-empty">
            <div className="admin-spinner" style={{ margin: "0 auto 10px" }} />
            Loading reports...
          </div>
        ) : reports.length === 0 ? (
          <div className="admin-empty">No reports match the selected filters.</div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Target</th>
                  <th>Reason & Details</th>
                  <th>Reporter</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((rep) => (
                  <tr key={rep._id}>
                    <td>
                      <span
                        className="admin-badge admin-badge-muted"
                        style={{ textTransform: "capitalize", marginBottom: "4px" }}
                      >
                        {rep.targetType}
                      </span>
                      <div style={{ fontWeight: 600 }}>
                        {rep.targetType === "listing"
                          ? rep.targetDetails?.title || "Deleted Listing"
                          : rep.targetDetails?.name || "Unknown User"}
                      </div>
                      {rep.targetType === "listing" && rep.targetDetails?.seller?.name && (
                        <div style={{ fontSize: "12px", color: "#94a3b8" }}>
                          Seller: {rep.targetDetails.seller.name}
                        </div>
                      )}
                      {rep.targetType === "user" && rep.targetDetails?.email && (
                        <div style={{ fontSize: "12px", color: "#94a3b8" }}>
                          {rep.targetDetails.email}
                        </div>
                      )}
                    </td>

                    <td style={{ maxWidth: "280px" }}>
                      <div style={{ fontWeight: 600, color: "#fbbf24" }}>
                        {REASON_LABELS[rep.reason] ?? rep.reason}
                      </div>
                      <div style={{ fontSize: "12.5px", color: "#cbd5e1", marginTop: "3px" }}>
                        {rep.details || "No extra details provided."}
                      </div>
                      {rep.resolutionNotes && (
                        <div style={{ fontSize: "12px", color: "#94a3b8", marginTop: "4px" }}>
                          Note: {rep.resolutionNotes}
                        </div>
                      )}
                    </td>

                    <td>
                      <div>{rep.reporter?.name || "Student"}</div>
                      <div style={{ fontSize: "12px", color: "#94a3b8" }}>
                        {rep.reporter?.email || ""}
                      </div>
                    </td>

                    <td>
                      <span className={STATUS_BADGE[rep.status]}>
                        {rep.status.replaceAll("_", " ")}
                      </span>
                    </td>

                    <td style={{ fontSize: "12.5px", color: "#94a3b8" }}>
                      {new Date(rep.createdAt).toLocaleDateString()}
                    </td>

                    <td>
                      <div className="admin-actions-row">
                        <button
                          className="admin-btn admin-btn-sm admin-btn-secondary"
                          onClick={() => setDetailsReport(rep)}
                        >
                          <Eye size={14} />
                          Details
                        </button>

                        <button
                          className="admin-btn admin-btn-sm admin-btn-secondary"
                          onClick={() => openResolveModal(rep)}
                        >
                          <CheckCircle2 size={14} />
                          Resolve
                        </button>

                        {rep.status === "pending" && (
                          <button
                            className="admin-btn admin-btn-sm admin-btn-secondary"
                            disabled={busyId === rep._id}
                            onClick={() => handleMarkReviewed(rep)}
                          >
                            Mark Reviewed
                          </button>
                        )}

                        {rep.targetType === "listing" &&
                          rep.targetDetails &&
                          rep.targetDetails.approvalStatus !== "rejected" && (
                            <button
                              className="admin-btn admin-btn-sm admin-btn-danger"
                              disabled={busyId === rep._id}
                              onClick={() => {
                                setModalError("");
                                setConfirmAction({ type: "reject_listing", report: rep });
                              }}
                              title="Reject reported listing"
                            >
                              <XCircle size={14} />
                              Reject Item
                            </button>
                          )}

                        {((rep.targetType === "user" &&
                          rep.targetDetails &&
                          !rep.targetDetails.isBlocked) ||
                          (rep.targetType === "listing" &&
                            rep.targetDetails?.seller?._id &&
                            !rep.targetDetails.seller.isBlocked &&
                            rep.targetDetails.seller.role !== "admin")) && (
                          <button
                            className="admin-btn admin-btn-sm admin-btn-danger"
                            disabled={busyId === rep._id}
                            onClick={() => {
                              setModalError("");
                              setConfirmAction({ type: "block_user", report: rep });
                            }}
                            title="Block target user"
                          >
                            <ShieldBan size={14} />
                            Block User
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

      {detailsReport && (
        <div className="admin-modal-overlay" role="dialog" aria-modal="true">
          <div className="admin-modal" style={{ maxWidth: "560px" }}>
            <div className="admin-modal-header">
              <h3>Report Details</h3>
              <button
                className="admin-icon-btn"
                onClick={() => setDetailsReport(null)}
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ display: "grid", gap: "12px", fontSize: "13.5px" }}>
              <div>
                <div style={{ color: "#94a3b8", fontSize: "12px" }}>Status & Reason</div>
                <div style={{ display: "flex", gap: "8px", alignItems: "center", marginTop: "4px" }}>
                  <span className={STATUS_BADGE[detailsReport.status]}>
                    {detailsReport.status.replaceAll("_", " ")}
                  </span>
                  <strong>{REASON_LABELS[detailsReport.reason] ?? detailsReport.reason}</strong>
                </div>
              </div>

              <div>
                <div style={{ color: "#94a3b8", fontSize: "12px" }}>Reported Target</div>
                <div style={{ marginTop: "4px" }}>
                  <strong style={{ textTransform: "capitalize" }}>
                    [{detailsReport.targetType}]
                  </strong>{" "}
                  {detailsReport.targetType === "listing"
                    ? detailsReport.targetDetails?.title || "Listing unavailable"
                    : detailsReport.targetDetails?.name || "User unavailable"}
                  {detailsReport.targetType === "listing" && detailsReport.targetDetails && (
                    <div style={{ fontSize: "12px", color: "#94a3b8", marginTop: "3px" }}>
                      {detailsReport.targetDetails.price} EGP · Moderation:{" "}
                      {detailsReport.targetDetails.approvalStatus}
                      {detailsReport.targetDetails.seller?.name
                        ? ` · Seller: ${detailsReport.targetDetails.seller.name}`
                        : ""}
                    </div>
                  )}
                  {detailsReport.targetType === "user" && detailsReport.targetDetails && (
                    <div style={{ fontSize: "12px", color: "#94a3b8", marginTop: "3px" }}>
                      {detailsReport.targetDetails.email} ·{" "}
                      {detailsReport.targetDetails.isBlocked ? "Blocked" : "Active"}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <div style={{ color: "#94a3b8", fontSize: "12px" }}>Reporter</div>
                <div>
                  {detailsReport.reporter?.name || "Unknown"} (
                  {detailsReport.reporter?.email || "—"})
                </div>
              </div>

              <div>
                <div style={{ color: "#94a3b8", fontSize: "12px" }}>Report Details</div>
                <p style={{ margin: "4px 0 0", color: "#e2e8f0" }}>
                  {detailsReport.details || "No extra details provided."}
                </p>
              </div>

              {detailsReport.resolutionNotes && (
                <div>
                  <div style={{ color: "#94a3b8", fontSize: "12px" }}>Resolution Notes</div>
                  <p style={{ margin: "4px 0 0", color: "#cbd5e1" }}>
                    {detailsReport.resolutionNotes}
                  </p>
                </div>
              )}

              <div style={{ color: "#94a3b8", fontSize: "12px" }}>
                Submitted: {new Date(detailsReport.createdAt).toLocaleString()}
                {detailsReport.resolvedAt
                  ? ` · Resolved: ${new Date(detailsReport.resolvedAt).toLocaleString()}`
                  : ""}
              </div>
            </div>

            <div className="admin-modal-actions">
              <button
                className="admin-btn admin-btn-secondary"
                onClick={() => setDetailsReport(null)}
              >
                Close
              </button>
              <button
                className="admin-btn admin-btn-primary"
                onClick={() => {
                  const target = detailsReport;
                  setDetailsReport(null);
                  openResolveModal(target);
                }}
              >
                Update Status
              </button>
            </div>
          </div>
        </div>
      )}

      {activeReport && (
        <div className="admin-modal-overlay" role="dialog" aria-modal="true">
          <div className="admin-modal">
            <div className="admin-modal-header">
              <h3>Resolve Report</h3>
              <button
                className="admin-icon-btn"
                onClick={() => setActiveReport(null)}
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>

            {modalError && <div className="admin-alert admin-alert-error">{modalError}</div>}

            <div className="admin-field">
              <label htmlFor="report-status">Resolution Status</label>
              <select
                id="report-status"
                className="admin-select"
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value as ReportStatus)}
              >
                <option value="pending">Pending</option>
                <option value="reviewed">Reviewed</option>
                <option value="action_taken">Action Taken</option>
                <option value="dismissed">Dismissed</option>
              </select>
            </div>

            <div className="admin-field">
              <label htmlFor="report-notes">Moderator Notes</label>
              <textarea
                id="report-notes"
                className="admin-textarea"
                placeholder="Document findings or disciplinary actions taken..."
                value={resolutionNotes}
                onChange={(e) => setResolutionNotes(e.target.value)}
              />
            </div>

            <div className="admin-modal-actions">
              <button
                className="admin-btn admin-btn-secondary"
                onClick={() => setActiveReport(null)}
              >
                Cancel
              </button>
              <button
                className="admin-btn admin-btn-primary"
                disabled={busyId === activeReport._id}
                onClick={handleSaveResolution}
              >
                Save Decision
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmAction && (
        <div className="admin-modal-overlay" role="dialog" aria-modal="true">
          <div className="admin-modal">
            <div className="admin-modal-header">
              <h3>
                {confirmAction.type === "reject_listing"
                  ? "Confirm Listing Rejection"
                  : "Confirm User Block"}
              </h3>
              <button
                className="admin-icon-btn"
                onClick={() => setConfirmAction(null)}
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>

            <p style={{ margin: "0 0 14px", color: "#cbd5e1", fontSize: "14px", lineHeight: 1.5 }}>
              {confirmAction.type === "reject_listing"
                ? `Reject "${confirmAction.report.targetDetails?.title || "this listing"}" and mark the report as action taken?`
                : `Block "${
                    confirmAction.report.targetType === "user"
                      ? confirmAction.report.targetDetails?.name || "this user"
                      : confirmAction.report.targetDetails?.seller?.name || "this seller"
                  }" and mark the report as action taken?`}
            </p>

            {modalError && <div className="admin-alert admin-alert-error">{modalError}</div>}

            <div className="admin-modal-actions">
              <button
                className="admin-btn admin-btn-secondary"
                onClick={() => setConfirmAction(null)}
              >
                Cancel
              </button>
              <button
                className="admin-btn admin-btn-danger"
                disabled={busyId === confirmAction.report._id}
                onClick={() =>
                  confirmAction.type === "reject_listing"
                    ? handleQuickRejectListing(confirmAction.report)
                    : handleQuickBlockUser(confirmAction.report)
                }
              >
                {confirmAction.type === "reject_listing" ? "Reject Listing" : "Block User"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
