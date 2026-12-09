import { useCallback, useEffect, useState } from "react";
import { Check, Eye, Search, X, XCircle } from "lucide-react";
import {
  approveAdminListingApi,
  getAdminCategoriesApi,
  getAdminListingsApi,
  rejectAdminListingApi,
  resolveMediaUrl,
  type AdminCategory,
  type AdminListing,
} from "../../services/admin.api";

export const ListingsModeration = () => {
  const [listings, setListings] = useState<AdminListing[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [approvalStatus, setApprovalStatus] = useState("pending");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalError, setModalError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const [rejectTarget, setRejectTarget] = useState<AdminListing | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [previewListing, setPreviewListing] = useState<AdminListing | null>(null);

  useEffect(() => {
    getAdminCategoriesApi()
      .then((res) => setCategories(res.categories))
      .catch(() => {});
  }, []);

  const fetchListings = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const data = await getAdminListingsApi({
        page,
        limit: 9,
        approvalStatus,
        ...(statusFilter !== "all" ? { status: statusFilter } : {}),
        ...(search.trim() ? { search: search.trim() } : {}),
        ...(categoryFilter ? { category: categoryFilter } : {}),
      });
      setListings(data.listings);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } catch (err: any) {
      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to load listings"
      );
    } finally {
      setLoading(false);
    }
  }, [page, approvalStatus, statusFilter, search, categoryFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchListings();
    }, 220);
    return () => clearTimeout(timer);
  }, [fetchListings]);

  const handleApprove = async (item: AdminListing) => {
    try {
      setBusyId(item._id);
      setError("");
      setFeedback("");
      await approveAdminListingApi(item._id);
      setFeedback(`"${item.title}" has been approved and published.`);
      void fetchListings();
    } catch (err: any) {
      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to approve listing"
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectTarget) return;
    if (rejectReason.trim().length < 3) {
      setModalError("Please enter a rejection reason (at least 3 characters).");
      return;
    }
    try {
      setBusyId(rejectTarget._id);
      setError("");
      setModalError("");
      setFeedback("");
      await rejectAdminListingApi(rejectTarget._id, rejectReason.trim());
      setFeedback(`"${rejectTarget.title}" was rejected.`);
      setRejectTarget(null);
      setRejectReason("");
      void fetchListings();
    } catch (err: any) {
      setModalError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to reject listing"
      );
    } finally {
      setBusyId(null);
    }
  };

  const badgeForStatus = (status: AdminListing["approvalStatus"]) => {
    if (status === "approved") return "admin-badge admin-badge-success";
    if (status === "rejected") return "admin-badge admin-badge-danger";
    return "admin-badge admin-badge-warning";
  };

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h2>Listings Moderation</h2>
          <p>Review student-submitted items before they appear in the public marketplace.</p>
        </div>
        <span className="admin-badge admin-badge-muted">{total} listings</span>
      </div>

      {error && <div className="admin-alert admin-alert-error">{error}</div>}
      {feedback && <div className="admin-alert admin-alert-success">{feedback}</div>}

      <div className="admin-card" style={{ marginBottom: "20px" }}>
        <div className="admin-toolbar" style={{ marginBottom: 0 }}>
          <div className="admin-search-box">
            <Search size={16} className="admin-search-icon" />
            <input
              type="text"
              className="admin-input"
              placeholder="Search title, description, brand, or faculty..."
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
            />
          </div>

          <select
            className="admin-select"
            value={approvalStatus}
            onChange={(e) => {
              setPage(1);
              setApprovalStatus(e.target.value);
            }}
            aria-label="Filter by approval status"
          >
            <option value="pending">Pending Approval</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="all">All Statuses</option>
          </select>

          <select
            className="admin-select"
            value={categoryFilter}
            onChange={(e) => {
              setPage(1);
              setCategoryFilter(e.target.value);
            }}
            aria-label="Filter by category"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat._id}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            className="admin-select"
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            aria-label="Filter by listing state"
          >
            <option value="all">Active & Sold</option>
            <option value="active">Active Only</option>
            <option value="sold">Sold Only</option>
            <option value="deleted">Deleted Only</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="admin-card admin-empty">
          <div className="admin-spinner" style={{ margin: "0 auto 10px" }} />
          Loading listings...
        </div>
      ) : listings.length === 0 ? (
        <div className="admin-card admin-empty">
          No listings found for this moderation filter.
        </div>
      ) : (
        <div className="admin-listings-grid">
          {listings.map((item) => {
            const cover = resolveMediaUrl(item.images?.[0]);
            return (
              <article key={item._id} className="admin-listing-card">
                <div className="admin-listing-media">
                  {cover ? (
                    <img src={cover} alt={item.title} />
                  ) : (
                    <span className="admin-listing-media-empty">No image uploaded</span>
                  )}
                  <span
                    className={`${badgeForStatus(
                      item.approvalStatus
                    )} admin-listing-status-float`}
                    style={{ textTransform: "capitalize" }}
                  >
                    {item.approvalStatus}
                  </span>
                </div>

                <div className="admin-listing-body">
                  <div>
                    <h3 className="admin-listing-title">{item.title}</h3>
                    <div className="admin-listing-price">{item.price} EGP</div>
                  </div>

                  <p className="admin-listing-desc">{item.description}</p>

                  <div className="admin-listing-meta">
                    <span>
                      Seller: <strong>{item.seller?.name || "Unknown"}</strong>
                      {item.seller?.faculty ? ` · ${item.seller.faculty}` : ""}
                    </span>
                    <span>
                      Category: {item.category?.name || "Uncategorized"} · Condition:{" "}
                      {item.condition.replaceAll("_", " ")}
                    </span>
                    {item.rejectionReason && item.approvalStatus === "rejected" && (
                      <span style={{ color: "#fca5a5" }}>
                        Rejection reason: {item.rejectionReason}
                      </span>
                    )}
                  </div>

                  <div className="admin-listing-footer">
                    <button
                      className="admin-btn admin-btn-sm admin-btn-secondary"
                      onClick={() => setPreviewListing(item)}
                    >
                      <Eye size={14} />
                      Inspect
                    </button>

                    {item.approvalStatus !== "approved" && (
                      <button
                        className="admin-btn admin-btn-sm admin-btn-success"
                        disabled={busyId === item._id}
                        onClick={() => handleApprove(item)}
                      >
                        <Check size={14} />
                        Approve
                      </button>
                    )}

                    {item.approvalStatus !== "rejected" && (
                      <button
                        className="admin-btn admin-btn-sm admin-btn-danger"
                        disabled={busyId === item._id}
                        onClick={() => {
                          setModalError("");
                          setRejectTarget(item);
                          setRejectReason(item.rejectionReason || "");
                        }}
                      >
                        <XCircle size={14} />
                        Reject
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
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
            onClick={() => setPage((p) => p - 1)}
          >
            Previous
          </button>
          <button
            className="admin-btn admin-btn-sm admin-btn-secondary"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </button>
        </div>
      </div>

      {rejectTarget && (
        <div className="admin-modal-overlay" role="dialog" aria-modal="true">
          <div className="admin-modal">
            <div className="admin-modal-header">
              <h3>Reject Listing</h3>
              <button
                className="admin-icon-btn"
                onClick={() => setRejectTarget(null)}
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>
            <p style={{ margin: "0 0 14px", color: "#cbd5e1", fontSize: "14px" }}>
              Provide a clear reason for rejecting <strong>{rejectTarget.title}</strong>{" "}
              so the student can revise and resubmit.
            </p>
            {modalError && <div className="admin-alert admin-alert-error">{modalError}</div>}
            <div className="admin-field">
              <label htmlFor="reject-reason">Rejection Reason *</label>
              <textarea
                id="reject-reason"
                className="admin-textarea"
                placeholder="e.g., Blurry photos, prohibited item, or mismatched category"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
              />
            </div>
            <div className="admin-modal-actions">
              <button
                className="admin-btn admin-btn-secondary"
                onClick={() => setRejectTarget(null)}
              >
                Cancel
              </button>
              <button
                className="admin-btn admin-btn-danger"
                disabled={busyId === rejectTarget._id}
                onClick={handleConfirmReject}
              >
                Reject Listing
              </button>
            </div>
          </div>
        </div>
      )}

      {previewListing && (
        <div className="admin-modal-overlay" role="dialog" aria-modal="true">
          <div className="admin-modal" style={{ maxWidth: "620px" }}>
            <div className="admin-modal-header">
              <h3>{previewListing.title}</h3>
              <button
                className="admin-icon-btn"
                onClick={() => setPreviewListing(null)}
                aria-label="Close preview"
              >
                <X size={16} />
              </button>
            </div>
            {previewListing.images?.length > 0 && (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))",
                  gap: "10px",
                  marginBottom: "16px",
                }}
              >
                {previewListing.images.map((img, i) => (
                  <img
                    key={i}
                    src={resolveMediaUrl(img)}
                    alt={`${previewListing.title} ${i + 1}`}
                    style={{
                      width: "100%",
                      height: "120px",
                      objectFit: "cover",
                      borderRadius: "10px",
                      border: "1px solid rgba(255,255,255,0.1)",
                    }}
                  />
                ))}
              </div>
            )}
            <p style={{ margin: "0 0 12px", color: "#e2e8f0", lineHeight: 1.6 }}>
              {previewListing.description}
            </p>
            <div className="admin-details-grid">
              <div>
                <div style={{ color: "#94a3b8", fontSize: "12px" }}>Price & Type</div>
                <span>{previewListing.price} EGP · {previewListing.type}</span>
              </div>
              <div>
                <div style={{ color: "#94a3b8", fontSize: "12px" }}>Category & Condition</div>
                <span>
                  {previewListing.category?.name || "Uncategorized"} ·{" "}
                  {previewListing.condition.replaceAll("_", " ")}
                </span>
              </div>
              <div>
                <div style={{ color: "#94a3b8", fontSize: "12px" }}>Seller</div>
                <span>
                  {previewListing.seller?.name || "Unknown"} ({previewListing.seller?.email || "—"})
                </span>
              </div>
              <div>
                <div style={{ color: "#94a3b8", fontSize: "12px" }}>Brand / Faculty</div>
                <span>
                  {previewListing.brand || "—"}
                  {previewListing.faculty ? ` · ${previewListing.faculty}` : ""}
                </span>
              </div>
              <div>
                <div style={{ color: "#94a3b8", fontSize: "12px" }}>Meetup & Contact</div>
                <span>
                  {previewListing.pSpot || "—"}
                  {previewListing.pContact ? ` · ${previewListing.pContact}` : ""}
                </span>
              </div>
              <div>
                <div style={{ color: "#94a3b8", fontSize: "12px" }}>Moderation & Submitted</div>
                <span style={{ textTransform: "capitalize" }}>
                  {previewListing.approvalStatus} ·{" "}
                  {new Date(previewListing.createdAt).toLocaleString()}
                </span>
              </div>
            </div>
            {previewListing.exWith && (
              <div style={{ fontSize: "13px", color: "#cbd5e1", marginBottom: "10px" }}>
                <strong>Exchange preference:</strong> {previewListing.exWith}
              </div>
            )}
            {previewListing.rejectionReason && (
              <div className="admin-alert admin-alert-error">
                <strong>Rejection reason:</strong> {previewListing.rejectionReason}
              </div>
            )}
            <div className="admin-modal-actions">
              {previewListing.approvalStatus !== "approved" && (
                <button
                  className="admin-btn admin-btn-success"
                  disabled={busyId === previewListing._id}
                  onClick={() => {
                    const target = previewListing;
                    setPreviewListing(null);
                    void handleApprove(target);
                  }}
                >
                  <Check size={15} />
                  Approve
                </button>
              )}
              {previewListing.approvalStatus !== "rejected" && (
                <button
                  className="admin-btn admin-btn-danger"
                  disabled={busyId === previewListing._id}
                  onClick={() => {
                    const target = previewListing;
                    setPreviewListing(null);
                    setModalError("");
                    setRejectTarget(target);
                    setRejectReason(target.rejectionReason || "");
                  }}
                >
                  <XCircle size={15} />
                  Reject
                </button>
              )}
              <button
                className="admin-btn admin-btn-secondary"
                onClick={() => setPreviewListing(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
