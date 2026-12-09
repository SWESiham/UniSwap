import { Moon, Sun } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useTheme } from "../hooks/useTheme";
import { useLanguage } from "../hooks/useLanguage";

export const ThemeToggleButton = ({ className = "" }: { className?: string }) => {
  const { isDark, toggleTheme } = useTheme();
  const { t } = useTranslation();

  return (
    <button
      type="button"
      className={`us-theme-toggle ${className}`.trim()}
      onClick={toggleTheme}
      aria-label={isDark ? t("common.switchToLight") : t("common.switchToDark")}
      title={isDark ? t("common.switchToLight") : t("common.switchToDark")}
    >
      {isDark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
};

export const LanguageSwitcher = ({ className = "" }: { className?: string }) => {
  const { language, setLanguage } = useLanguage();
  const { t } = useTranslation();

  return (
    <div
      className={`us-lang-switcher ${className}`.trim()}
      role="group"
      aria-label={t("common.languageSelector")}
    >
      <button
        type="button"
        className={`us-lang-btn ${language === "en" ? "active" : ""}`}
        onClick={() => setLanguage("en")}
        aria-pressed={language === "en"}
      >
        EN
      </button>
      <button
        type="button"
        className={`us-lang-btn ${language === "ar" ? "active" : ""}`}
        onClick={() => setLanguage("ar")}
        aria-pressed={language === "ar"}
      >
        AR
      </button>
    </div>
  );
};

export const ThemeLanguageControls = ({
  className = "",
}: {
  className?: string;
}) => {
  return (
    <div className={`us-controls-group ${className}`.trim()}>
      <LanguageSwitcher />
      <ThemeToggleButton />
    </div>
  );
};
