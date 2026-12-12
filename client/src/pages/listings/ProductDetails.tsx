import { useContext, useEffect, useState, type FormEvent } from "react";
import "./ProductDetails.css";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Flag, MessageCircle, Package, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  contactSeller,
  dListing,
  rListing,
  rUserListing,
  sListing,
  rCategoryListings,
} from "../../services/listings.api";
import { extractApiError } from "../../utils";
import { getListingCover, getListingGalleryUrls } from "../../utils/mediaUrl";
import ProductCard from "../../components/marketplace/ProductCard";
import { AuthContext } from "../../context/AuthContext";
import { createReportApi, type ReportTargetType } from "../../services/reports.api";
import type { ReportReason } from "../../services/admin.api";

const ProductDetails = () => {
  const [actImg, setActImg] = useState(0);
  const [mainImageFailed, setMainImageFailed] = useState(false);
  const [list, setList] = useState<any>(null);
  const [lists, setLists] = useState<any[]>([]);
  const [similarItems, setSimilarItems] = useState<any[]>([]);
  const { id } = useParams<{ id: string }>();
  const nav = useNavigate();
  const { user } = useContext(AuthContext);
  const { t, i18n } = useTranslation();
  const [isMarkingSold, setIsMarkingSold] = useState(false);
  const [contactingSeller, setContactingSeller] = useState(false);
  const [contactError, setContactError] = useState("");

  const [reportOpen, setReportOpen] = useState(false);
  const [reportTargetType, setReportTargetType] = useState<ReportTargetType>("listing");
  const [reportReason, setReportReason] = useState<ReportReason>("spam_scam");
  const [reportDetails, setReportDetails] = useState("");
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportError, setReportError] = useState("");
  const [reportSuccess, setReportSuccess] = useState("");

  const handleDelete = async () => {
    if (!id || !window.confirm("Are you sure you want to delete this listing?"))
      return;
    try {
      await dListing(id);
      nav("/");
    } catch (error) {
      console.error("Failed to delete listing:", error);
    }
  };

  const markSold = async () => {
    if (!id || isMarkingSold) return;
    try {
      setIsMarkingSold(true);
      const updatedListing = await sListing(id);
      if (updatedListing) {
        setList((prev: any) => ({ ...prev, ...updatedListing }));
      }
    } catch (error) {
      console.error("Failed to mark as sold:", error);
    } finally {
      setIsMarkingSold(false);
    }
  };

  useEffect(() => {
    const rOneListing = async () => {
      if (!id) return;
      try {
        const listing = await rListing(id);
        setList(listing);
        setActImg(0);
        setMainImageFailed(false);

        const sellerId = listing?.seller?._id;
        if (sellerId) {
          try {
            const uLists = await rUserListing(sellerId);
            setLists(uLists.listings);
          } catch (err) {
            console.error("Failed to fetch seller listings", err);
          }
        }

        const categoryId = listing?.category?._id || listing?.category;
        if (categoryId) {
          try {
            const catData = await rCategoryListings(categoryId);
            const allCatItems = Array.isArray(catData)
              ? catData
              : catData?.listings || [];
            const filtered = allCatItems.filter(
              (item: any) =>
                item._id !== listing._id &&
                (item.isApproved === true || item.approvalStatus === "approved") &&
                (item.category?._id === categoryId ||
                  item.category === categoryId),
            );
            setSimilarItems(filtered.slice(0, 4));
          } catch (err) {
            console.error("Failed to fetch similar items", err);
          }
        }
      } catch (err) {
        console.error("Failed to fetch product details");
      }
    };
    rOneListing();
  }, [id]);

  if (!list) {
    return <div className="product-container">Product not found.</div>;
  }

  const getInitials = (name?: string) => {
    if (!name) return "U";
    return name
      .trim()
      .split(" ")
      .map((word) => word[0].toUpperCase())
      .join("");
  };

  const galleryUrls = getListingGalleryUrls(list.images, list._id);
  const isSold = list.status === "sold" || list.isSold;
  const viewerId = user?._id || user?.id;
  const isOwner = Boolean(viewerId && list.seller?._id && viewerId === list.seller._id);
  const canContactSeller =
    !isOwner &&
    !isSold &&
    list.approvalStatus === "approved" &&
    list.status === "active";

  const handleContactSeller = async () => {
    if (!id) return;
    if (!user) {
      nav("/login", { state: { from: `/product/${id}` } });
      return;
    }
    setContactingSeller(true);
    setContactError("");
    try {
      const conversation = await contactSeller(id);
      nav(`/chat/${conversation._id}`);
    } catch (err) {
      setContactError(
        extractApiError(
          err,
          t("dev4.contactSellerError"),
          i18n.language as "en" | "ar",
        ),
      );
    } finally {
      setContactingSeller(false);
    }
  };

  const handleOpenReport = () => {
    setReportTargetType("listing");
    setReportReason("spam_scam");
    setReportDetails("");
    setReportError("");
    setReportSuccess("");
    setReportOpen(true);
  };

  const handleSubmitReport = async (e: FormEvent) => {
    e.preventDefault();
    const targetId = reportTargetType === "listing" ? list._id : list.seller?._id;
    if (!targetId) {
      setReportError("Target could not be identified.");
      return;
    }
    try {
      setReportSubmitting(true);
      setReportError("");
      await createReportApi({
        targetType: reportTargetType,
        target: targetId,
        reason: reportReason,
        ...(reportDetails.trim() ? { details: reportDetails.trim() } : {}),
      });
      setReportSuccess("Your report has been submitted for admin review.");
      setReportDetails("");
    } catch (err: any) {
      setReportError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Could not submit report"
      );
    } finally {
      setReportSubmitting(false);
    }
  };

  return (
    <div className="product-page-wrapper">
      <div className="product-container">
        <div className="product-left">
          <div className="main-image-wrapper">
            {galleryUrls[actImg] && !mainImageFailed ? (
              <img
                src={galleryUrls[actImg]}
                alt={list.title}
                className="main-image"
                onError={() => setMainImageFailed(true)}
              />
            ) : (
              <div className="main-image-placeholder" aria-hidden>
                <Package size={56} strokeWidth={1.25} />
              </div>
            )}
          </div>
          <div className="thumbnails-wrapper">
            {galleryUrls.length > 1 &&
              galleryUrls.map((img: string, idx: number) => (
                <img
                  key={idx}
                  src={img}
                  alt={`thumb ${idx}`}
                  className={`thumbnail ${actImg === idx ? "active" : ""}`}
                  onClick={() => {
                    setActImg(idx);
                    setMainImageFailed(false);
                  }}
                />
              ))}
          </div>
          <div className="description-section">
            <h3>Description</h3>
            <p>{list.description}</p>
          </div>
        </div>
        <div className="product-right">
          <div className="tags-wrapper">
            <span className="tag tag-new">{list.condition}</span>
            {isSold ? (
              <span className="tag tag-sold">Sold</span>
            ) : (
              <span className="tag tag-pending">{list.approvalStatus}</span>
            )}
          </div>
          <h1 className="product-title">{list.title}</h1>
          <h2 className="product-price">{list.price} EGP</h2>
          {list.approvalStatus === "rejected" && list.rejectionReason && (
            <div className="rejection-banner">
              <strong>Moderation feedback:</strong> {list.rejectionReason}
            </div>
          )}
          <div className="details-grid">
            <div className="detail-card glass-card">
              <span className="detail-label">Category</span>
              <span className="detail-value">{list.category?.name}</span>
            </div>
            <div className="detail-card glass-card">
              <span className="detail-label">Brand</span>
              <span className="detail-value">{list.brand}</span>
            </div>
            <div className="detail-card glass-card">
              <span className="detail-label">Preferred Contact</span>
              <span className="detail-value">{list.pContact}</span>
            </div>
            <div className="detail-card glass-card">
              <span className="detail-label">Preferred Spot</span>
              <span className="detail-value">{list.pSpot}</span>
            </div>

            <div
              className={`detail-card glass-card ${
                list.type === "both" || list.type === "exchange"
                  ? ""
                  : "full-width"
              }`}
            >
              <span className="detail-label">Posted</span>
              <span className="detail-value">
                {new Date(list.createdAt)
                  .toLocaleString("en-GB", {
                    day: "numeric",
                    month: "numeric",
                    year: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                    hour12: true,
                  })
                  .replace(/\//g, "-")
                  .replace(",", "")}
              </span>
            </div>

            {(list.type === "both" || list.type === "exchange") && (
              <div className="detail-card glass-card">
                <span className="detail-label">Exchange With</span>
                <span className="detail-value">{list.exWith || "—"}</span>
              </div>
            )}
          </div>
          <div className="action-buttons">
            {isOwner ? (
              <>
                <button
                  className="btn btn-outline"
                  onClick={() => nav(`/edit-item/${list._id}`)}
                >
                  Edit
                </button>
                <button
                  className="btn btn-outline"
                  onClick={markSold}
                  disabled={isMarkingSold || isSold}
                >
                  <span>♡</span>{" "}
                  {isSold
                    ? "Sold"
                    : isMarkingSold
                      ? "Updating..."
                      : "Mark as sold"}
                </button>
                <button className="btn btn-danger" onClick={handleDelete}>
                  <span>🗑</span> Delete listing
                </button>
              </>
            ) : (
              <>
                {canContactSeller && (
                  <button
                    type="button"
                    className="btn btn-contact-seller"
                    onClick={handleContactSeller}
                    disabled={contactingSeller}
                  >
                    <MessageCircle size={18} />
                    {contactingSeller
                      ? t("dev4.contactingSeller")
                      : t("dev4.contactSeller")}
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-report"
                  onClick={handleOpenReport}
                >
                  <Flag size={15} /> Report
                </button>
              </>
            )}
          </div>
          {contactError && (
            <div className="contact-seller-error" role="alert">
              {contactError}
            </div>
          )}
          {!user && canContactSeller && (
            <p className="contact-seller-hint">{t("dev4.loginToContactSeller")}</p>
          )}
          <div className="safety-banner">
            Never pay online. Meet on campus in a public spot and check the item
            first.
          </div>
          <div className="seller-section glass-card">
            <h3 className="section-title">Seller</h3>
            <div className="seller-info">
              <div className="seller-avatar">
                {getInitials(list.seller?.name)}
              </div>
              <div className="seller-details">
                <h4>{list.seller?.name}</h4>
                <p>{list.seller?.faculty}</p>
                <div className="seller-rating">
                  ⭐0 <span>(0)</span>
                </div>
              </div>
            </div>
            <hr className="divider" />
            <h3 className="section-title">Other items from this seller</h3>
            {lists && lists.length > 0 ? (
              lists
                .filter((l: any) => l._id !== list?._id && (l.isApproved === true || l.approvalStatus === "approved"))
                .slice(0, 3)
                .map((l: any) => (
                  <div
                    className="other-item"
                    key={l._id}
                    onClick={() => nav(`/product/${l._id}`)}
                    style={{ cursor: "pointer" }}
                  >
                    <img
                      src={getListingCover(l.images, l._id)}
                      alt={l.title}
                    />
                    <div className="other-item-details">
                      <p className="item-name">{l.title}</p>
                      <p className="item-price">{l.price} EGP</p>
                    </div>
                  </div>
                ))
            ) : (
              <p className="no-items-text">No other items from this seller.</p>
            )}
          </div>
        </div>
      </div>

      {similarItems.length > 0 && (
        <div className="similar-items-section">
          <h2 className="similar-title">Similar items</h2>
          <div className="similar-grid">
            {similarItems.map((item: any) => (
              <div
                key={item._id}
                onClick={() => nav(`/product/${item._id}`)}
                style={{ cursor: "pointer" }}
              >
                <ProductCard
                  product={{
                    name: item.title,
                    price: `${item.price} EGP`,
                    condition: item.condition,
                    image: getListingCover(item.images, item._id),
                    listingId: item._id,
                    faculty: item.seller?.faculty || item.pSpot || "Campus",
                    type:
                      item.type === "sell"
                        ? "For sale"
                        : item.type === "both"
                          ? "Sale or exchange"
                          : "Exchange",
                    time: new Date(item.createdAt).toLocaleDateString("en-GB"),
                    match: false,
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      )}
      {reportOpen && (
        <div className="report-modal-overlay" role="dialog" aria-modal="true">
          <div className="report-modal">
            <div className="report-modal-header">
              <h3>Submit Safety Report</h3>
              <button
                type="button"
                className="report-close-btn"
                onClick={() => setReportOpen(false)}
                aria-label="Close report dialog"
              >
                <X size={16} />
              </button>
            </div>

            {!user ? (
              <div className="report-auth-notice">
                <p>Please sign in to report a listing or seller.</p>
                <div className="report-modal-actions">
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => setReportOpen(false)}
                  >
                    Close
                  </button>
                  <Link to="/login" className="btn btn-report-submit">
                    Go to Login
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitReport} className="report-form">
                {reportError && <div className="report-alert report-alert-error">{reportError}</div>}
                {reportSuccess && (
                  <div className="report-alert report-alert-success">{reportSuccess}</div>
                )}

                <div className="report-field">
                  <label htmlFor="report-target-type">What are you reporting?</label>
                  <select
                    id="report-target-type"
                    value={reportTargetType}
                    onChange={(e) => setReportTargetType(e.target.value as ReportTargetType)}
                  >
                    <option value="listing">This listing ({list.title})</option>
                    {list.seller?._id && (
                      <option value="user">
                        This seller ({list.seller?.name || "Student"})
                      </option>
                    )}
                  </select>
                </div>

                <div className="report-field">
                  <label htmlFor="report-reason-select">Reason</label>
                  <select
                    id="report-reason-select"
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value as ReportReason)}
                  >
                    <option value="prohibited_item">Prohibited item</option>
                    <option value="spam_scam">Spam or scam</option>
                    <option value="inappropriate_content">Inappropriate content</option>
                    <option value="fake_account">Fake account</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div className="report-field">
                  <label htmlFor="report-details-input">Additional details (optional)</label>
                  <textarea
                    id="report-details-input"
                    rows={3}
                    maxLength={1000}
                    placeholder="Describe the issue for the moderation team..."
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                  />
                </div>

                <div className="report-modal-actions">
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => setReportOpen(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-report-submit"
                    disabled={reportSubmitting}
                  >
                    {reportSubmitting ? "Submitting..." : "Submit Report"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductDetails;