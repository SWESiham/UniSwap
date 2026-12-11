import { LanguageSwitcher } from "../../components/ThemeLanguageControls";
import { accountErrorKey } from "../auth/accountErrorKey";
import { useTranslation } from "react-i18next";
import { useContext, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { AuthContext } from "../../context/AuthContext";
import { api } from "../../services/api";
import "./Profile.css";

export function Settings() {
  const { t } = useTranslation();
  const { user, setUser } = useContext(AuthContext);
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const form = new FormData(event.currentTarget);
    const currentPassword = String(form.get("currentPassword"));
    const newPassword = String(form.get("newPassword"));
    setError("");
    if (newPassword !== form.get("confirmPassword")) {
      setError("account.mismatchNew");
      return;
    }
    if (new TextEncoder().encode(newPassword).length > 72) {
      setError("account.shorter");
      return;
    }
    setSaving(true);
    const token = localStorage.getItem("token");
    try {
      await api.patch("/api/auth/change-password", { currentPassword, newPassword });
      if (localStorage.getItem("token") !== token) return;
      localStorage.removeItem("token");
      setUser(null);
      navigate("/login", { replace: true, state: { passwordChanged: true } });
    } catch (failure) {
      if (localStorage.getItem("token") !== token) return;
      if (axios.isAxiosError(failure) && [401, 403].includes(failure.response?.status ?? 0)) {
        localStorage.removeItem("token");
        setUser(null);
        return;
      }
      setError(axios.isAxiosError(failure)
        ? accountErrorKey(failure.response?.data?.error, "account.changeError")
        : "account.changeError");
    } finally {
      setSaving(false);
    }
  }

  return <section className="account-profile">
    <div className="account-profile-card">
      <LanguageSwitcher className="account-language" />
      <h1>{t("account.settings")}</h1>
      <p>{user.email}</p>
      <h2>{t("account.change")}</h2>
      <p>{t("account.changeHint")}</p>
      <form onSubmit={changePassword}>
        <fieldset disabled={saving}>
          <label>{t("account.current")}<input name="currentPassword" type="password" autoComplete="current-password" required maxLength={200} /></label>
          <label>{t("account.newPassword")}<input name="newPassword" type="password" autoComplete="new-password" required minLength={8} /></label>
          <label>{t("account.confirmNew")}<input name="confirmPassword" type="password" autoComplete="new-password" required minLength={8} /></label>
          {error && <p role="alert">{t(error)}</p>}
          <div className="account-profile-actions">
            <button type="submit">{saving ? t("account.saving") : t("account.change")}</button>
            <Link to="/profile">{t("account.backProfile")}</Link>
          </div>
        </fieldset>
      </form>
    </div>
  </section>;
}
