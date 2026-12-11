import { LanguageSwitcher } from "../../components/ThemeLanguageControls";
import { useTranslation } from "react-i18next";
import { useContext, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import { AuthContext } from "../../context/AuthContext";
import { api } from "../../services/api";
import "./Profile.css";

type ProfileData = {
  id: string;
  name: string;
  email: string;
  faculty?: string;
  department?: string;
};

export function Profile({ editing = false }: { editing?: boolean }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { state } = useLocation();
  const { setUser } = useContext(AuthContext);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  function sessionExpired(error: unknown) {
    return axios.isAxiosError(error) && [401, 403].includes(error.response?.status ?? 0);
  }

  useEffect(() => {
    const request = new AbortController();
    const token = localStorage.getItem("token");
    api.get<{ user: ProfileData }>("/api/users/me", { signal: request.signal })
      .then(({ data }) => setProfile(data.user))
      .catch((error: unknown) => {
        if (request.signal.aborted) return;
        if (sessionExpired(error) && localStorage.getItem("token") === token) {
          localStorage.removeItem("token");
          setUser(null);
          return;
        }
        setError("account.loadProfileError");
      })
      .finally(() => { if (!request.signal.aborted) setLoading(false); });
    return () => request.abort();
  }, [attempt, setUser]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || !profile) return;
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name")).trim();
    if (!name) {
      setError("account.nameError");
      return;
    }
    const token = localStorage.getItem("token");
    setError("");
    setSaving(true);
    try {
      const { data } = await api.patch<{ user: ProfileData }>("/api/users/me", {
        name,
        faculty: String(form.get("faculty")).trim(),
        department: String(form.get("department")).trim(),
      });
      if (localStorage.getItem("token") !== token) return;
      setUser({ ...data.user, id: profile.id });
      navigate("/profile", { replace: true, state: { saved: true } });
    } catch (error) {
      if (localStorage.getItem("token") !== token) return;
      if (sessionExpired(error)) {
        localStorage.removeItem("token");
        setUser(null);
      } else {
        setError("account.saveProfileError");
      }
    } finally {
      setSaving(false);
    }
  }

  return <main className="account-profile">
    <section className="account-profile-card" aria-labelledby="profile-title">
      <LanguageSwitcher className="account-language" />
      <h1 id="profile-title">{editing ? t("account.edit") : t("account.profile")}</h1>
      {!editing && profile && state?.saved && <p role="status">{t("account.saved")}</p>}
      {loading && <p role="status">{t("account.loadingProfile")}</p>}
      {error && <p role="alert">{t(error)}</p>}
      {!loading && !profile && <button type="button" onClick={() => {
        setError("");
        setLoading(true);
        setAttempt(attempt + 1);
      }}>{t("account.retry")}</button>}
      {profile && (editing ? (
        <form onSubmit={save}>
          <fieldset disabled={saving}>
            <label>{t("account.name")}<input name="name" autoComplete="name" required maxLength={100} defaultValue={profile.name} /></label>
            <label>{t("account.faculty")}<input name="faculty" maxLength={100} defaultValue={profile.faculty ?? ""} /></label>
            <label>{t("account.department")}<input name="department" maxLength={100} defaultValue={profile.department ?? ""} /></label>
            <div className="account-profile-actions">
              <button type="submit">{saving ? t("account.saving") : t("account.save")}</button>
              <Link to="/profile">{t("account.cancel")}</Link>
            </div>
          </fieldset>
        </form>
      ) : (
        <>
          <dl>
            <dt>{t("account.name")}</dt><dd>{profile.name}</dd>
            <dt>{t("account.emailShort")}</dt><dd>{profile.email}</dd>
            <dt>{t("account.faculty")}</dt><dd>{profile.faculty || t("account.notSet")}</dd>
            <dt>{t("account.department")}</dt><dd>{profile.department || t("account.notSet")}</dd>
          </dl>
          <div className="account-profile-actions">
            <Link className="account-profile-primary" to="/profile/edit">{t("account.edit")}</Link>
            <Link to="/dashboard">{t("account.dashboard")}</Link>
          </div>
        </>
      ))}
    </section>
  </main>;
}
