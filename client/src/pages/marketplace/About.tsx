import { createElement, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowUpRight } from "lucide-react";
import { useScrollReveal } from "../../hooks/useScrollReveal";
import campusImage from "../../assets/img1.jpg";
import "./About.css";

const PRINCIPLE_COUNT = 4;
const GLANCE_COUNT = 3;
const PLATFORM_LINKS = [
  { to: "/browse", index: 0 },
  { to: "/requests", index: 1 },
  { to: "/messages", index: 2 },
] as const;

export default function About() {
  const { t } = useTranslation();

  return (
    <div className="about-page">
      <div className="about-shell">
        <Reveal as="header" className="about-header">
          <p className="about-kicker">{t("about.pageEyebrow")}</p>
          <h1>{t("about.pageTitle")}</h1>
          <p className="about-tagline">{t("about.tagline")}</p>
        </Reveal>

        <section
          className="about-glance about-section-spaced"
          aria-labelledby="about-glance-heading"
        >
          <Reveal>
            <h2 id="about-glance-heading">{t("about.glanceTitle")}</h2>
          </Reveal>
          <ul className="about-glance-list">
            {Array.from({ length: GLANCE_COUNT }, (_, index) => (
              <Reveal as="li" key={index} delay={index * 100}>
                <span className="about-glance-label">
                  {t(`about.glance.${index}.label`)}
                </span>
                <p>{t(`about.glance.${index}.text`)}</p>
              </Reveal>
            ))}
          </ul>
        </section>

        <div className="about-layout about-section-spaced">
          <Reveal as="article" className="about-story">
            <h2>{t("about.storyTitle")}</h2>
            <p>{t("about.storyP1")}</p>
            <blockquote className="about-pullquote">
              {t("about.pullQuote")}
            </blockquote>
            <p>{t("about.storyP2")}</p>
            <p>{t("about.storyP3")}</p>
          </Reveal>

          <Reveal as="figure" className="about-figure about-reveal-media" delay={140}>
            <img src={campusImage} alt={t("about.storyImageAlt")} />
            <figcaption>{t("about.storyCaption")}</figcaption>
          </Reveal>
        </div>

        <section
          className="about-mv about-section-spaced"
          aria-labelledby="about-mv-heading"
        >
          <Reveal>
            <h2 id="about-mv-heading">{t("about.mvSectionTitle")}</h2>
          </Reveal>
          <div className="about-mv-grid">
            <Reveal className="about-mv-card" delay={0}>
              <h3>{t("about.missionTitle")}</h3>
              <p>{t("about.missionText")}</p>
            </Reveal>
            <Reveal className="about-mv-card" delay={130}>
              <h3>{t("about.visionTitle")}</h3>
              <p>{t("about.visionText")}</p>
            </Reveal>
          </div>
        </section>

        <section
          className="about-principles about-section-spaced"
          aria-labelledby="about-principles-heading"
        >
          <Reveal>
            <h2 id="about-principles-heading">{t("about.principlesTitle")}</h2>
          </Reveal>
          <ul className="about-principles-list">
            {Array.from({ length: PRINCIPLE_COUNT }, (_, index) => (
              <Reveal as="li" key={index} delay={(index % 2) * 80 + Math.floor(index / 2) * 100}>
                <span className="about-principle-index" aria-hidden>
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div>
                  <strong>{t(`about.principles.${index}.title`)}</strong>
                  <span>{t(`about.principles.${index}.body`)}</span>
                </div>
              </Reveal>
            ))}
          </ul>
        </section>

        <section
          className="about-platform about-section-spaced"
          aria-labelledby="about-platform-heading"
        >
          <Reveal>
            <h2 id="about-platform-heading">{t("about.platformTitle")}</h2>
          </Reveal>
          <ul className="about-platform-list">
            {PLATFORM_LINKS.map(({ to, index }) => (
              <Reveal as="li" key={to} delay={index * 110}>
                <div>
                  <h3>{t(`about.platformLinks.${index}.title`)}</h3>
                  <p>{t(`about.platformLinks.${index}.body`)}</p>
                </div>
                <Link to={to} className="about-platform-link">
                  {t(`about.platformLinks.${index}.cta`)}
                  <ArrowUpRight size={16} aria-hidden />
                </Link>
              </Reveal>
            ))}
          </ul>
        </section>

        <Reveal as="section" className="about-origin about-section-spaced">
          <h2>{t("about.originTitle")}</h2>
          <p>{t("about.originBody")}</p>
        </Reveal>

        <Reveal as="footer" className="about-footer-note">
          <p className="about-footer-lead">
            {t("about.footerLead")}{" "}
            <Link to="/browse">{t("about.linkBrowse")}</Link>
            <span className="about-footer-sep">·</span>
            <Link to="/register">{t("about.linkRegister")}</Link>
          </p>
          <p className="about-footer-meta">{t("about.footerMeta")}</p>
        </Reveal>
      </div>
    </div>
  );
}

function Reveal({
  as = "div",
  className = "",
  delay = 0,
  children,
}: {
  as?: keyof HTMLElementTagNameMap;
  className?: string;
  delay?: number;
  children: ReactNode;
}) {
  const ref = useScrollReveal<HTMLElement>();
  const style = { "--reveal-delay": `${delay}ms` } as CSSProperties;

  return createElement(
    as,
    {
      ref,
      className: `about-reveal ${className}`.trim(),
      style,
    },
    children
  );
}