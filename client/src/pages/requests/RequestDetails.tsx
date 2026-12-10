import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { HandMetal, MessageCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AuthContext } from "../../context/AuthContext";
import {
  getMatchingListings,
  getRequestById,
} from "../../services/requests.api";
import {
  acceptOffer,
  createOffer,
  declineOffer,
  getOffersForRequest,
} from "../../services/offers.api";
import { rUserListing } from "../../services/listings.api";
import { extractApiError } from "../../utils";
import type { Listing, Offer, StudentRequest } from "../../types";
import { getCurrentUserId } from "../../hooks/useChatSocket";
import "./requests-shared.css";

function getId(value: string | { _id: string }) {
  return typeof value === "object" ? value._id : value;
}

function listingImage(listing: Listing) {
  const path = listing.images?.[0];
  if (!path) return undefined;
  const base = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "") || "";
  if (path.startsWith("http")) return path;
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

export default function RequestDetails() {
  const { id } = useParams();
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();

  const [request, setRequest] = useState<StudentRequest | null>(null);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [matchCount, setMatchCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [listings, setListings] = useState<Listing[]>([]);
  const [selectedListing, setSelectedListing] = useState("");
  const [offerMessage, setOfferMessage] = useState("");
  const [submittingOffer, setSubmittingOffer] = useState(false);

  const reload = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      const [req, offerList] = await Promise.all([
        getRequestById(id),
        getOffersForRequest(id),
      ]);
      setRequest(req);
      setOffers(offerList);
      if (user) {
        try {
          const matches = await getMatchingListings(id);
          setMatchCount(matches.count);
        } catch {
          setMatchCount(0);
        }
      }
    } catch (err) {
      setError(
        extractApiError(err, t("dev4.loadRequestError"), i18n.language as "en" | "ar"),
      );
    } finally {
      setLoading(false);
    }
  }, [id, user, t, i18n.language]);

  useEffect(() => {
    reload();
  }, [reload]);

  const ownerId = request ? getId(request.user) : "";
  const currentUserId = getCurrentUserId(user);
  const isOwner = Boolean(currentUserId && ownerId === currentUserId);

  const openOfferModal = async () => {
    if (!user) {
      navigate("/login");
      return;
    }
    try {
      const response = await rUserListing(currentUserId);
      const all: Listing[] = response?.listings || response?.data || response || [];
      const eligible = (Array.isArray(all) ? all : []).filter(
        (listing) =>
          listing.approvalStatus === "approved" &&
          listing.status === "active" &&
          !listing.isSold &&
          getId(listing.category) === getId(request!.category),
      );
      setListings(eligible);
      setSelectedListing(eligible[0]?._id || "");
      setModalOpen(true);
    } catch (err) {
      setError(
        extractApiError(err, t("dev4.loadListingsError"), i18n.language as "en" | "ar"),
      );
    }
  };

  const submitOffer = async () => {
    if (!id || !selectedListing) return;
    setSubmittingOffer(true);
    try {
      const result = await createOffer(id, {
        listingId: selectedListing,
        ...(offerMessage.trim() ? { message: offerMessage.trim() } : {}),
      });
      const conversationId =
        typeof result.offer.conversation === "string"
          ? result.offer.conversation
          : (result.offer.conversation as { _id?: string } | undefined)?._id;
      setModalOpen(false);
      if (conversationId) {
        navigate(`/chat/${conversationId}`);
      } else {
        await reload();
      }
    } catch (err) {
      setError(
        extractApiError(err, t("dev4.createOfferError"), i18n.language as "en" | "ar"),
      );
    } finally {
      setSubmittingOffer(false);
    }
  };

  const handleAccept = async (offerId: string) => {
    try {
      await acceptOffer(offerId);
      await reload();
    } catch (err) {
      setError(
        extractApiError(err, t("dev4.acceptOfferError"), i18n.language as "en" | "ar"),
      );
    }
  };

  const handleDecline = async (offerId: string) => {
    try {
      await declineOffer(offerId);
      await reload();
    } catch (err) {
      setError(
        extractApiError(err, t("dev4.declineOfferError"), i18n.language as "en" | "ar"),
      );
    }
  };

  const requesterName = useMemo(() => {
    if (!request) return "";
    return typeof request.user === "object" ? request.user.name || "" : "";
  }, [request]);

  const categoryName = useMemo(() => {
    if (!request) return "";
    return typeof request.category === "object" ? request.category.name || "" : "";
  }, [request]);

  if (loading) return <div className="dev4-page dev4-loading">{t("dev4.loading")}</div>;
  if (!request) return <div className="dev4-page dev4-error">{error || t("dev4.notFound")}</div>;

  return (
    <div className="dev4-page">
      <Link to="/requests" className="dev4-btn dev4-btn-secondary" style={{ marginBottom: 16 }}>
        {t("dev4.backToBoard")}
      </Link>

      {error && <div className="dev4-error">{error}</div>}

      {user && matchCount > 0 && !isOwner && request.status === "open" && (
        <div className="dev4-banner">
          {t("dev4.matchingBanner", { count: matchCount })}
        </div>
      )}

      <article className="dev4-card">
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <span className={`dev4-badge dev4-badge-${request.status}`}>
            {t(`dev4.status.${request.status}`)}
          </span>
          {request.budget != null && (
            <strong>{t("dev4.budgetValue", { value: request.budget })}</strong>
          )}
        </div>
        <h1 style={{ margin: "12px 0" }}>{request.title}</h1>
        <p style={{ lineHeight: 1.7, color: "#4f5f52" }}>{request.description}</p>
        <motionDetailsGrid>
          <span>{t("dev4.requester")}: {requesterName || t("dev4.unknownUser")}</span>
          <span>{t("dev4.category")}: {categoryName}</span>
          {request.faculty && <span>{t("dev4.fieldFaculty")}: {request.faculty}</span>}
        </motionDetailsGrid>

        {!isOwner && request.status === "open" && (
          <button
            type="button"
            className="dev4-btn dev4-btn-primary"
            style={{ marginTop: 16 }}
            onClick={openOfferModal}
          >
            <HandMetal size={18} />
            {t("dev4.iHaveThis")}
          </button>
        )}
      </article>

      <section className="dev4-offers">
        <h2>{t("dev4.offersSection")}</h2>
        {offers.length === 0 ? (
          <div className="dev4-empty dev4-card">{t("dev4.noOffers")}</div>
        ) : (
          offers.map((offer) => {
            const listing = typeof offer.listing === "object" ? offer.listing : null;
            const conversationId =
              typeof offer.conversation === "string" ? offer.conversation : undefined;
            return (
              <div key={offer._id} className="dev4-card dev4-offer-row">
                <div>
                  <strong>{listing?.title || t("dev4.listing")}</strong>
                  <div style={{ color: "#647267", fontSize: 14 }}>
                    {t(`dev4.offerStatus.${offer.status}`)}
                    {listing?.price != null && ` • ${listing.price}`}
                  </div>
                  {offer.message && <p style={{ margin: "8px 0 0" }}>{offer.message}</p>}
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {conversationId && (
                    <Link to={`/chat/${conversationId}`} className="dev4-btn dev4-btn-secondary">
                      <MessageCircle size={16} />
                      {t("dev4.openChat")}
                    </Link>
                  )}
                  {isOwner && offer.status === "pending" && (
                    <>
                      <button
                        type="button"
                        className="dev4-btn dev4-btn-primary"
                        onClick={() => handleAccept(offer._id)}
                      >
                        {t("dev4.accept")}
                      </button>
                      <button
                        type="button"
                        className="dev4-btn dev4-btn-secondary"
                        onClick={() => handleDecline(offer._id)}
                      >
                        {t("dev4.decline")}
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </section>

      {modalOpen && (
        <motionModal onClose={() => setModalOpen(false)} title={t("dev4.chooseListing")}>
          {listings.length === 0 ? (
            <p>{t("dev4.noEligibleListings")}</p>
          ) : (
            listings.map((listing) => (
              <button
                type="button"
                key={listing._id}
                className={`dev4-listing-pick ${selectedListing === listing._id ? "selected" : ""}`}
                onClick={() => setSelectedListing(listing._id)}
              >
                {listingImage(listing) ? (
                  <img src={listingImage(listing)} alt={listing.title} />
                ) : (
                  <motionThumb />
                )}
                <div style={{ textAlign: "start" }}>
                  <strong>{listing.title}</strong>
                  <div style={{ fontSize: 13, color: "#647267" }}>{listing.price}</div>
                </div>
              </button>
            ))
          )}
          <label style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 12 }}>
            {t("dev4.offerMessageLabel")}
            <textarea
              value={offerMessage}
              onChange={(e) => setOfferMessage(e.target.value)}
              rows={3}
              maxLength={500}
            />
          </label>
          <motionModalActions>
            <button
              type="button"
              className="dev4-btn dev4-btn-primary"
              disabled={!selectedListing || submittingOffer}
              onClick={submitOffer}
            >
              {submittingOffer ? t("dev4.sending") : t("dev4.sendOffer")}
            </button>
            <button type="button" className="dev4-btn dev4-btn-secondary" onClick={() => setModalOpen(false)}>
              {t("dev4.cancel")}
            </button>
          </motionModalActions>
        </motionModal>
      )}
    </div>
  );
}

function motionDetailsGrid({ children }: { children: React.ReactNode }) {
  return (
    <motionGrid>{children}</motionGrid>
  );
}

function motionGrid({ children }: { children: React.ReactNode }) {
  return (
    <motionFlex>{children}</motionFlex>
  );
}

function motionFlex({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 16, marginTop: 16, color: "#5f6f62" }}>
      {children}
    </div>
  );
}

function motionModal({
  children,
  onClose,
  title,
}: {
  children: React.ReactNode;
  onClose: () => void;
  title: string;
}) {
  return (
    <div className="dev4-modal-overlay" onClick={onClose}>
      <div className="dev4-modal" onClick={(e) => e.stopPropagation()}>
        <h3 style={{ marginTop: 0 }}>{title}</h3>
        {children}
      </div>
    </div>
  );
}

function motionModalActions({ children }: { children: React.ReactNode }) {
  return <div className="dev4-form-actions" style={{ marginTop: 16 }}>{children}</div>;
}

function motionThumb() {
  return <motionPlaceholder />;
}

function motionPlaceholder() {
  return <div style={{ width: 56, height: 56, borderRadius: 10, background: "#eceee9" }} />;
}