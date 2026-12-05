import { createContext, useEffect, useState, type ReactNode } from "react";
import i18n, { getSavedLanguage } from "../i18n";

export type Language = "en" | "ar";
export type Direction = "ltr" | "rtl";

export interface LanguageContextValue {
  language: Language;
  dir: Direction;
  isRtl: boolean;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
}

const STORAGE_KEY = "uniswap-lang";

function applyLanguageToDocument(lang: Language) {
  const dir: Direction = lang === "ar" ? "rtl" : "ltr";
  const root = document.documentElement;
  root.lang = lang;
  root.dir = dir;
  document.body.dir = dir;
}

export const LanguageContext = createContext<LanguageContextValue | null>(null);

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [language, setLanguageState] = useState<Language>(getSavedLanguage);

  useEffect(() => {
    applyLanguageToDocument(language);
    if (i18n.language !== language) {
      void i18n.changeLanguage(language);
    }
    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // Ignore storage write errors
    }
  }, [language]);

  const setLanguage = (next: Language) => setLanguageState(next);
  const toggleLanguage = () =>
    setLanguageState((prev) => (prev === "en" ? "ar" : "en"));

  const dir: Direction = language === "ar" ? "rtl" : "ltr";

  return (
    <LanguageContext.Provider
      value={{
        language,
        dir,
        isRtl: dir === "rtl",
        setLanguage,
        toggleLanguage,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};
