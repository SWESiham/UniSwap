import { useTranslation } from "react-i18next";
import { useContext } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";

export function AccountRoute() {
  const { t } = useTranslation();
  const { user, loading } = useContext(AuthContext);
  if (loading) return <p role="status">{t("account.checking")}</p>;
  if (!user) return <Navigate to="/login" replace />;
  return <Outlet />;
}
