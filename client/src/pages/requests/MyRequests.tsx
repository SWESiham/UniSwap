import { useContext, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AuthContext } from "../../context/AuthContext";
import { deleteRequest, getMyRequests } from "../../services/requests.api";
import { extractApiError } from "../../utils";
import type { StudentRequest } from "../../types";
import "./requests-shared.css";

export default function MyRequests() {
  const { user, loading: authLoading } = useContext(AuthContext);
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const [requests, setRequests] = useState<StudentRequest[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const limit = 10;

  useEffect(() => {
    if (!authLoading && !user) navigate("/login", { replace: true });
  }, [authLoading, user, navigate]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const load = async () => {
      try {
        setLoading(true);
        const data = await getMyRequests({ page, limit });
        if (!cancelled) {
          setRequests(data.requests);
          setTotal(data.total);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            extractApiError(err, t("dev4.loadRequestsError"), i18n.language as "en" | "ar"),
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [user, page, t, i18n.language]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  const handleDelete = async (id: string) => {
    if (!window.confirm(t("dev4.confirmDelete"))) return;
    try {
      await deleteRequest(id);
      setRequests((prev) => prev.filter((r) => r._id !== id));
    } catch (err) {
      setError(
        extractApiError(err, t("dev4.deleteRequestError"), i18n.language as "en" | "ar"),
      );
    }
  };

  if (authLoading || loading) {
    return <div className="dev4-page dev4-loading">{t("dev4.loading")}</div>;
  }

  return (
    <div className="dev4-page">
      <div className="dev4-header">
        <div>
          <h1>{t("dev4.myRequestsTitle")}</h1>
          <p>{t("dev4.myRequestsSubtitle")}</p>
        </div>
        <Link to="/requests/new" className="dev4-btn dev4-btn-primary">
          {t("dev4.postRequest")}
        </Link>
      </div>

      {error && <div className="dev4-error">{error}</div>}
      {requests.length === 0 ? (
        <div className="dev4-empty dev4-card">{t("dev4.noMyRequests")}</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {requests.map((request) => (
            <motionRow
              key={request._id}
              request={request}
              onDelete={() => handleDelete(request._id)}
              t={t}
            />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="dev4-form-actions" style={{ marginTop: 20 }}>
          <button
            type="button"
            className="dev4-btn dev4-btn-secondary"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            {t("dev4.prevPage")}
          </button>
          <span>
            {t("dev4.pageOf", { page, total: totalPages })}
          </span>
          <button
            type="button"
            className="dev4-btn dev4-btn-secondary"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            {t("dev4.nextPage")}
          </button>
        </div>
      )}
    </div>
  );
}

function motionRow({
  request,
  onDelete,
  t,
}: {
  request: StudentRequest;
  onDelete: () => void;
  t: (key: string, options?: Record<string, unknown>) => string;
}) {
  return (
    <motionCard className="dev4-card">
      <motionCardHeader>
        <div>
          <span className={`dev4-badge dev4-badge-${request.status}`}>
            {t(`dev4.status.${request.status}`)}
          </span>
          <h3 style={{ margin: "8px 0 0" }}>{request.title}</h3>
        </div>
        <motionActions>
          {request.status === "open" && (
            <Link to={`/requests/${request._id}/edit`} className="dev4-btn dev4-btn-secondary">
              {t("dev4.edit")}
            </Link>
          )}
          <Link to={`/requests/${request._id}`} className="dev4-btn dev4-btn-secondary">
            {t("dev4.view")}
          </Link>
          <button type="button" className="dev4-btn dev4-btn-danger" onClick={onDelete}>
            {t("dev4.delete")}
          </button>
        </motionActions>
      </motionCardHeader>
    </motionCard>
  );
}

function motionCard({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <motionWrapper className={className}>{children}</motionWrapper>;
}

function motionCardHeader({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
      {children}
    </div>
  );
}

function motionActions({ children }: { children: React.ReactNode }) {
  return <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>{children}</div>;
}

function motionWrapper({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <motionDiv className={className}>{children}</motionDiv>;
}

function motionDiv({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={className}>{children}</div>;
}