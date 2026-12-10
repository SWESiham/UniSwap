import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Plus, Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { getCategories } from "../../services/categories.api";
import { getRequests } from "../../services/requests.api";
import { extractApiError } from "../../utils";
import type { StudentRequest } from "../../types";
import "./requests-shared.css";

function getCategoryName(category: StudentRequest["category"]) {
  if (typeof category === "object" && category?.name) return category.name;
  return "";
}

function getUserName(user: StudentRequest["user"]) {
  if (typeof user === "object" && user?.name) return user.name;
  return "";
}

function getCategoryId(category: StudentRequest["category"]) {
  if (typeof category === "object" && category?._id) return String(category._id);
  if (typeof category === "string") return category;
  return "";
}

function requestMatchesFilters(
  request: StudentRequest,
  search: string,
  category: string,
) {
  if (category && getCategoryId(request.category) !== category) {
    return false;
  }
  if (search) {
    const q = search.toLowerCase();
    const haystack = `${request.title} ${request.description}`.toLowerCase();
    if (!haystack.includes(q)) return false;
  }
  return true;
}

export default function RequestsBoard() {
  const { t, i18n } = useTranslation();
  const [requests, setRequests] = useState<StudentRequest[]>([]);
  const [categories, setCategories] = useState<Array<{ _id: string; name: string }>>([]);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const fetchSeq = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput.trim()), 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    getCategories()
      .then((data) => {
        if (Array.isArray(data)) setCategories(data);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    const seq = ++fetchSeq.current;
    const load = async () => {
      try {
        setLoading(true);
        setError("");
        setRequests([]);

        const params: { search?: string; category?: string } = {};
        if (search) params.search = search;
        if (category) params.category = category;

        const data = await getRequests(params);
        if (seq !== fetchSeq.current) return;

        const list = Array.isArray(data.requests) ? data.requests : [];
        setRequests(list);
      } catch (err) {
        if (seq !== fetchSeq.current) return;
        setRequests([]);
        setError(
          extractApiError(err, t("dev4.loadRequestsError"), i18n.language as "en" | "ar"),
        );
      } finally {
        if (seq === fetchSeq.current) setLoading(false);
      }
    };
    void load();
  }, [search, category, t, i18n.language]);

  const visibleRequests = useMemo(
    () => requests.filter((r) => requestMatchesFilters(r, search, category)),
    [requests, search, category],
  );

  const headerSubtitle = useMemo(
    () => t("dev4.boardSubtitle"),
    [t],
  );

  return (
    <div className="dev4-page">
      <BoardHeader
        title={t("dev4.boardTitle")}
        subtitle={headerSubtitle}
        action={
          <Link to="/requests/new" className="dev4-btn dev4-btn-primary">
            <Plus size={18} />
            {t("dev4.postRequest")}
          </Link>
        }
      />

      <div className="dev4-toolbar">
        <div style={{ position: "relative", flex: 1, minWidth: 220 }}>
          <Search
            size={18}
            style={{ position: "absolute", left: 14, top: 14, color: "#8a958c" }}
          />
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder={t("dev4.searchPlaceholder")}
            style={{ paddingLeft: 42 }}
          />
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">{t("dev4.allCategories")}</option>
          {categories.map((cat) => (
            <option key={cat._id} value={cat._id}>
              {cat.name}
            </option>
          ))}
        </select>
        <Link to="/requests/mine" className="dev4-btn dev4-btn-secondary">
          {t("dev4.myRequests")}
        </Link>
      </div>

      {loading && <div className="dev4-loading">{t("dev4.loading")}</div>}
      {!loading && error && <div className="dev4-error">{error}</div>}
      {!loading && !error && visibleRequests.length === 0 && (
        <div className="dev4-empty dev4-card">{t("dev4.noRequests")}</div>
      )}

      {!loading && !error && visibleRequests.length > 0 && (
        <div className="dev4-grid">
          {visibleRequests.map((request) => (
            <Link
              key={request._id}
              to={`/requests/${request._id}`}
              className="dev4-card dev4-request-card"
            >
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                <span className={`dev4-badge dev4-badge-${request.status}`}>
                  {t(`dev4.status.${request.status}`)}
                </span>
                {request.budget != null && (
                  <strong>{t("dev4.budgetValue", { value: request.budget })}</strong>
                )}
              </div>
              <h3 style={{ margin: 0 }}>{request.title}</h3>
              <p style={{ margin: 0, color: "#647267", lineHeight: 1.5 }}>
                {request.description.length > 140
                  ? `${request.description.slice(0, 140)}…`
                  : request.description}
              </p>
              <BoardMeta
                category={getCategoryName(request.category)}
                requester={getUserName(request.user)}
                offers={request.offersCount ?? 0}
                offersLabel={t("dev4.offersCount", { count: request.offersCount ?? 0 })}
              />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function BoardHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle: string;
  action: ReactNode;
}) {
  return (
    <div className="dev4-header">
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {action}
    </div>
  );
}

function BoardMeta({
  category,
  requester,
  offersLabel,
}: {
  category: string;
  requester: string;
  offers: number;
  offersLabel: string;
}) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 10, fontSize: 13, color: "#6a776c" }}>
      {category && <span>{category}</span>}
      {requester && <span>• {requester}</span>}
      <span>• {offersLabel}</span>
    </div>
  );
}