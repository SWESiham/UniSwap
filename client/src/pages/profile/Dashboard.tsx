import { LanguageSwitcher } from "../../components/ThemeLanguageControls";
import { useTranslation } from "react-i18next";
import { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { AuthContext } from "../../context/AuthContext";
import { api } from "../../services/api";
import "./Profile.css";

const sections = [
  { key: "listings", empty: "noListings" },
  { key: "favorites", empty: "noFavorites" },
  { key: "sold", empty: "noSold" },
  { key: "requests", empty: "noRequests" },
] as const;

type Entry = { _id: string; title: string; price?: number; budget?: number; status?: string; isSold?: boolean };
type Row = { _id: string; item: Entry | null };
type Results = { items: Entry[]; total: number } |
  { items: { _id: string; listing: Entry | null }[]; total: number } |
  { requests: Entry[]; total: number };

export function Dashboard() {
  const { t } = useTranslation();
  const { setUser } = useContext(AuthContext);
  const [section, setSection] = useState<(typeof sections)[number]>(sections[0]);
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const limit = 10;

  useEffect(() => {
    const request = new AbortController();
    const token = localStorage.getItem("token");
    api.get<Results>("/api/users/me/" + section.key, {
      signal: request.signal,
      params: { page, limit },
    }).then(({ data }) => {
      if (request.signal.aborted) return;
      const entries = "requests" in data ? data.requests : data.items;
      setRows(entries.map(entry => ({
        _id: entry._id,
        item: "listing" in entry ? entry.listing : entry,
      })));
      setTotal(data.total);
    }).catch((failure: unknown) => {
      if (request.signal.aborted) return;
      if (axios.isAxiosError(failure) && [401, 403].includes(failure.response?.status ?? 0)
        && localStorage.getItem("token") === token) {
        localStorage.removeItem("token");
        setUser(null);
        return;
      }
      setError(true);
    }).finally(() => {
      if (!request.signal.aborted) setLoading(false);
    });
    return () => request.abort();
  }, [section, page, attempt, setUser]);

  function startLoading() {
    setLoading(true);
    setError(false);
  }

  return <section className="account-profile">
    <div className="account-profile-card account-dashboard">
      <LanguageSwitcher className="account-language" />
      <Link to="/profile">{t("account.backProfile")}</Link>
      <h1>{t("account.dashboard")}</h1>
      <nav className="account-dashboard-sections" aria-label={t("account.sections")}>
        {sections.map(option => <button key={option.key} type="button" aria-pressed={section === option}
          onClick={() => {
            if (section === option) return;
            startLoading();
            setSection(option);
            setPage(1);
          }}>{t("account." + option.key)}</button>)}
      </nav>
      <h2>{t("account." + section.key)}{!loading && !error && " (" + total + ")"}</h2>
      {loading ? <p role="status">{t("account.loading")}</p> : error ? <>
        <p role="alert">{t("account.loadSection")}</p>
        <button type="button" onClick={() => { startLoading(); setAttempt(attempt + 1); }}>{t("account.retry")}</button>
      </> : rows.length === 0 ? <p>{t("account." + section.empty)}</p> : <ul className="account-dashboard-items">
        {rows.map(({ _id, item }) => <li key={_id}>
          {item ? <>
            <Link to={(section.key === "requests" ? "/requests/" : "/product/") + item._id}>{item.title}</Link>
            <span>{item.isSold || item.status === "sold" ? t("account.soldStatus") : item.status && t("account." + item.status, { defaultValue: item.status })}</span>
            {section.key === "requests"
              ? item.budget != null && <span>{t("account.budget", { amount: item.budget })}</span>
              : item.price != null && <span>{t("account.price", { amount: item.price })}</span>}
          </> : <span>{t("account.unavailable")}</span>}
        </li>)}
      </ul>}
      {!loading && !error && total > limit && <div className="account-profile-actions">
        <button type="button" disabled={page === 1} onClick={() => { startLoading(); setPage(page - 1); }}>{t("account.previous")}</button>
        <span>{t("account.page", { page, total: Math.ceil(total / limit) })}</span>
        <button type="button" disabled={page * limit >= total} onClick={() => { startLoading(); setPage(page + 1); }}>{t("account.next")}</button>
      </div>}
    </div>
  </section>;
}
