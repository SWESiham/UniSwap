import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { MessageCircle, PackageCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AuthContext } from "../../context/AuthContext";
import { getRequestById } from "../../services/requests.api";
import {
  acceptOffer,
  createOffer,
  declineOffer,
  getOffersForRequest,
} from "../../services/offers.api";
import { extractApiError } from "../../utils";
import type { Listing, Offer, StudentRequest } from "../../types";
import { getCurrentUserId } from "../../hooks/useChatSocket";
import "./requests-shared.css";

function normalizeId(value: unknown): string {
  if (value == null) return "";
  if (typeof value === "string") return value;
  if (typeof value === "object") {
    const record = value as { _id?: unknown; id?: unknown };
    if (record._id != null) return String(record._id);
    if (record.id != null) return String(record.id);
  }
  return "";
}

const OFFER_CONDITIONS = [
  "new",
  "like_new",
  "used",
  "very_good",
  "good",
  "acceptable",
] as const;

function listingImage(listing: Listing) {
  const path = listing.images?.[0];
  if (!path) return undefined;
  const base = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "") || "";
  if (path.startsWith("http")) return path;
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

function offererName(offerer: Offer["offerer"]) {
  if (typeof offerer === "object" && offerer?.name) return offerer.name;
  return "";
}

function listingCategoryName(listing: Listing | null) {
  if (!listing) return "";
  const cat = listing.category;
  if (typeof cat === "object" && cat?.name) return cat.name;
  return "";
}

export default function RequestDetails() {
  const { id } = useParams();
  const { user, loading: authLoading } = useContext(AuthContext);
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();

  const [request, setRequest] = useState<StudentRequest | null>(null);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [offerTitle, setOfferTitle] = useState("");
  const [offerDescription, setOfferDescription] = useState("");
  const [offerPrice, setOfferPrice] = useState("");
  const [offerCondition, setOfferCondition] =
    useState<(typeof OFFER_CONDITIONS)[number]>("good");
  const [offerMessage, setOfferMessage] = useState("");
  const [offerImages, setOfferImages] = useState<File[]>([]);
  const [submittingOffer, setSubmittingOffer] = useState(false);
  const [modalError, setModalError] = useState("");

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
    } catch (err) {
      setError(
        extractApiError(err, t("dev4.loadRequestError"), i18n.language as "en" | "ar"),
      );
    } finally {
      setLoading(false);
    }
  }, [id, t, i18n.language]);

  useEffect(() => {
    reload();
  }, [reload]);

  const ownerId = request ? normalizeId(request.user) : "";
  const currentUserId = normalizeId(user) || getCurrentUserId(user);
  const isOwner = Boolean(currentUserId && ownerId && currentUserId === ownerId);

  const imagePreviews = useMemo(
    () => offerImages.map((file) => ({ file, url: URL.createObjectURL(file) })),
    [offerImages],
  );

  useEffect(
    () => () => {
      imagePreviews.forEach((p) => URL.revokeObjectURL(p.url));
    },
    [imagePreviews],
  );

  const resetOfferForm = () => {
    setOfferTitle("");
    setOfferDescription("");
    setOfferPrice("");
    setOfferCondition("good");
    setOfferMessage("");
    setOfferImages([]);
    setModalError("");
  };

  const openOfferModal = () => {
    if (!user) {
      navigate("/login");
      return;
    }
    if (!id) return;
    resetOfferForm();
    setModalOpen(true);
  };

  const onOfferImagesChange = (fileList: FileList | null) => {
    if (!fileList?.length) return;
    const allowed = ["image/jpeg", "image/png"];
    const picked = Array.from(fileList).filter((f) => allowed.includes(f.type));
    if (!picked.length) {
      setModalError(t("dev4.offerImageTypeError"));
      return;
    }
    setModalError("");
    setOfferImages((prev) => [...prev, ...picked].slice(0, 6));
  };

  const removeOfferImage = (file: File) => {
    setOfferImages((prev) => prev.filter((f) => f !== file));
  };

  const submitOffer = async () => {
    if (!id) return;
    const title = offerTitle.trim();
    const description = offerDescription.trim();
    const price = Number(offerPrice);
    if (title.length < 3) {
      setModalError(t("dev4.offerTitleMin"));
      return;
    }
    if (description.length < 10) {
      setModalError(t("dev4.offerDescriptionMin"));
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      setModalError(t("dev4.offerPriceInvalid"));
      return;
    }
    if (offerImages.length === 0) {
      setModalError(t("dev4.offerImageRequired"));
      return;
    }
    setSubmittingOffer(true);
    setModalError("");
    try {
      const result = await createOffer(id, {
        title,
        description,
        price,
        condition: offerCondition,
        images: offerImages,
        ...(offerMessage.trim() ? { message: offerMessage.trim() } : {}),
      });
      const conversationId =
        typeof result.offer.conversation === "string"
          ? result.offer.conversation
          : (result.offer.conversation as { _id?: string } | undefined)?._id;
      setModalOpen(false);
      setError("");
      if (conversationId) {
        navigate(`/chat/${conversationId}`);
      } else {
        await reload();
      }
    } catch (err) {
      const message = extractApiError(
        err,
        t("dev4.createOfferError"),
        i18n.language as "en" | "ar",
      );
      setModalError(message);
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

  if (loading || authLoading) {
    return <div className="dev4-page dev4-loading">{t("dev4.loading")}</div>;
  }
  if (!request) return <div className="dev4-page dev4-error">{error || t("dev4.notFound")}</div>;

  return (
    <div className="dev4-page">
      <Link to="/requests" className="dev4-btn dev4-btn-secondary" style={{ marginBottom: 16 }}>
        {t("dev4.backToBoard")}
      </Link>

      {error && <div className="dev4-error">{error}</div>}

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
        <MotionDetailsGrid>
          <span>{t("dev4.requester")}: {requesterName || t("dev4.unknownUser")}</span>
          <span>{t("dev4.category")}: {categoryName}</span>
          {request.faculty && <span>{t("dev4.fieldFaculty")}: {request.faculty}</span>}
        </MotionDetailsGrid>

        {request.status !== "open" && (
          <div className="dev4-hint-box" role="status">
            {t("dev4.requestClosedHint")}
          </div>
        )}
        {request.status === "open" && isOwner && (
          <div className="dev4-hint-box" role="status">
            {t("dev4.ownerCannotOffer")}
          </div>
        )}
        {request.status === "open" && !user && (
          <Link to="/login" className="dev4-btn dev4-btn-primary dev4-cta-offer">
            {t("dev4.loginToOffer")}
          </Link>
        )}
        {request.status === "open" && user && !isOwner && (
          <button
            type="button"
            className="dev4-btn dev4-btn-primary dev4-cta-offer"
            onClick={openOfferModal}
          >
            <PackageCheck size={18} strokeWidth={2.25} />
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
            const listing =
              typeof offer.listing === "object" ? offer.listing : null;
            const thumb = listing ? listingImage(listing) : undefined;
            const conversationId =
              typeof offer.conversation === "string"
                ? offer.conversation
                : undefined;
            const seller = offererName(offer.offerer);
            const conditionKey = listing?.condition;
            const conditionLabel =
              conditionKey && OFFER_CONDITIONS.includes(conditionKey as never)
                ? t(`dev4.conditions.${conditionKey}`)
                : conditionKey
                  ? String(conditionKey).replaceAll("_", " ")
                  : "";
            return (
              <article key={offer._id} className="dev4-card dev4-offer-card">
                <div className="dev4-offer-card-media">
                  {thumb ? (
                    <img src={thumb} alt={listing?.title || ""} />
                  ) : (
                    <div className="dev4-offer-card-placeholder" aria-hidden />
                  )}
                </div>
                <div className="dev4-offer-card-body">
                  <div className="dev4-offer-card-head">
                    <h3 className="dev4-offer-card-title">
                      {listing?.title || t("dev4.listing")}
                    </h3>
                    <span
                      className={`dev4-badge dev4-badge-offer-${offer.status}`}
                    >
                      {t(`dev4.offerStatus.${offer.status}`)}
                    </span>
                  </div>
                  {listing?.price != null && (
                    <p className="dev4-offer-card-price">
                      {t("dev4.budgetValue", { value: listing.price })}
                    </p>
                  )}
                  <div className="dev4-offer-card-meta">
                    {conditionLabel && (
                      <span>{t("dev4.offerConditionShort", { value: conditionLabel })}</span>
                    )}
                    {listingCategoryName(listing) && (
                      <span>{listingCategoryName(listing)}</span>
                    )}
                    {seller && (
                      <span>{t("dev4.offerFrom", { name: seller })}</span>
                    )}
                  </div>
                  {listing?.description && (
                    <p className="dev4-offer-card-description">
                      {listing.description.length > 200
                        ? `${listing.description.slice(0, 200)}…`
                        : listing.description}
                    </p>
                  )}
                  {offer.message && (
                    <p className="dev4-offer-card-note">
                      <strong>{t("dev4.offerNoteLabel")}:</strong> {offer.message}
                    </p>
                  )}
                </div>
                <div className="dev4-offer-card-actions">
                  {conversationId && (
                    <Link
                      to={`/chat/${conversationId}`}
                      className="dev4-btn dev4-btn-secondary"
                    >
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
              </article>
            );
          })
        )}
      </section>

      {modalOpen && (
        <MotionModal
          onClose={() => {
            setModalOpen(false);
            resetOfferForm();
          }}
          title={t("dev4.offerFormTitle")}
        >
          <p className="dev4-modal-hint">
            {t("dev4.offerFormHint", { category: categoryName })}
            {request.budget != null
              ? ` ${t("dev4.offerFormBudget", { value: request.budget })}`
              : ""}
          </p>
          {modalError && <div className="dev4-error dev4-modal-error">{modalError}</div>}
          <div className="dev4-form dev4-offer-form">
            <label>
              {t("dev4.offerTitleLabel")}
              <input
                value={offerTitle}
                onChange={(e) => setOfferTitle(e.target.value)}
                maxLength={120}
                placeholder={t("dev4.offerTitlePlaceholder")}
              />
            </label>
            <label>
              {t("dev4.offerDescriptionLabel")}
              <textarea
                value={offerDescription}
                onChange={(e) => setOfferDescription(e.target.value)}
                rows={4}
                maxLength={2000}
                placeholder={t("dev4.offerDescriptionPlaceholder")}
              />
            </label>
            <div className="dev4-offer-form-row">
              <label>
                {t("dev4.offerPriceLabel")}
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={offerPrice}
                  onChange={(e) => setOfferPrice(e.target.value)}
                  placeholder="0"
                />
              </label>
              <label>
                {t("dev4.offerConditionLabel")}
                <select
                  value={offerCondition}
                  onChange={(e) =>
                    setOfferCondition(e.target.value as (typeof OFFER_CONDITIONS)[number])
                  }
                >
                  {OFFER_CONDITIONS.map((value) => (
                    <option key={value} value={value}>
                      {t(`dev4.conditions.${value}`)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="dev4-offer-photos">
              <span className="dev4-offer-photos-label">{t("dev4.offerPhotosLabel")}</span>
              <input
                type="file"
                accept="image/png,image/jpeg"
                multiple
                onChange={(e) => {
                  onOfferImagesChange(e.target.files);
                  e.target.value = "";
                }}
              />
              {imagePreviews.length > 0 && (
                <div className="dev4-offer-preview-grid">
                  {imagePreviews.map(({ file, url }) => (
                    <div key={url} className="dev4-offer-preview">
                      <img src={url} alt="" />
                      <button type="button" onClick={() => removeOfferImage(file)}>
                        {t("dev4.removePhoto")}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <label>
              {t("dev4.offerMessageLabel")}
              <textarea
                value={offerMessage}
                onChange={(e) => setOfferMessage(e.target.value)}
                rows={3}
                maxLength={500}
                placeholder={t("dev4.offerMessagePlaceholder")}
              />
            </label>
          </div>
          <MotionModalActions>
            <button
              type="button"
              className="dev4-btn dev4-btn-primary"
              disabled={submittingOffer}
              onClick={submitOffer}
            >
              {submittingOffer ? t("dev4.sending") : t("dev4.sendOffer")}
            </button>
            <button
              type="button"
              className="dev4-btn dev4-btn-secondary"
              onClick={() => {
                setModalOpen(false);
                resetOfferForm();
              }}
            >
              {t("dev4.cancel")}
            </button>
          </MotionModalActions>
        </MotionModal>
      )}
    </div>
  );
}

function MotionDetailsGrid({ children }: { children: React.ReactNode }) {
  return (
    <MotionGrid>{children}</MotionGrid>
  );
}

function MotionGrid({ children }: { children: React.ReactNode }) {
  return (
    <MotionFlex>{children}</MotionFlex>
  );
}

function MotionFlex({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 16, marginTop: 16, color: "#5f6f62" }}>
      {children}
    </div>
  );
}

function MotionModal({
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

function MotionModalActions({ children }: { children: React.ReactNode }) {
  return <div className="dev4-form-actions" style={{ marginTop: 16 }}>{children}</div>;
}