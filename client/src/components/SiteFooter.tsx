import { Link } from "react-router-dom";
import { Store } from "lucide-react";
import { useTranslation } from "react-i18next";
import "./SiteFooter.css";

const FOOTER_LINKS = [
  { path: "/", labelKey: "navbar.home" },
  { path: "/browse", labelKey: "navbar.browse" },
  { path: "/requests", labelKey: "navbar.requests" },
  { path: "/about", labelKey: "navbar.about" },
] as const;

export function SiteFooter() {
  const { t } = useTranslation();
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="site-footer-brand">
          <Link to="/" className="site-footer-logo">
            <Store size={20} strokeWidth={2.25} />
            <span>{t("siteFooter.brand")}</span>
          </Link>
          <p className="site-footer-tagline">{t("siteFooter.tagline")}</p>
        </div>

        <nav className="site-footer-nav" aria-label={t("siteFooter.navLabel")}>
          {FOOTER_LINKS.map(({ path, labelKey }) => (
            <Link key={path} to={path}>
              {t(labelKey)}
            </Link>
          ))}
        </nav>

        <div className="site-footer-meta">
          <p>{t("siteFooter.copyright", { year })}</p>
          <Link to="/admin/login" className="site-footer-admin">
            {t("siteFooter.admin")}
          </Link>
        </div>
      </div>
    </footer>
  );
}

export default SiteFooter;