// src/shared/hooks/useTranslation.tsx
import React, { ReactNode, useEffect } from "react";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";

// import translations (adjust the paths if your locale JSONs are elsewhere)
import en from "@/i18n/locales/en/translation.json";
import fr from "@/i18n/locales/fr/translation.json";

/**
 * Initialize i18next once
 * If you already initialize i18n somewhere else (e.g. src/i18n/index.ts),
 * remove the duplicate init below and instead just export the provider.
 */
if (!i18n.isInitialized) {
  i18n
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
      resources: {
        en: { translation: en },
        fr: { translation: fr }
      },
      fallbackLng: "en",
      debug: false,
      interpolation: {
        escapeValue: false
      },
      detection: {
        // use localStorage first (we store language there in Header), then navigator
        order: ["localStorage", "navigator"],
        caches: ["localStorage"]
      }
    })
    .catch((err) => {
      // guard: initialization errors shouldn't crash your app
      // eslint-disable-next-line no-console
      console.error("i18n init error:", err);
    });
}

/**
 * TranslationProvider - named export (so you can import with { TranslationProvider })
 * This is a simple provider that can be used to wrap the app/client tree.
 */
export const TranslationProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // Ensure i18n language matches localStorage on mount (Header already writes to localStorage)
  useEffect(() => {
    const stored = typeof window !== "undefined" ? localStorage.getItem("language") : null;
    if (stored && (stored === "en" || stored === "fr") && i18n.language !== stored) {
      i18n.changeLanguage(stored).catch(() => {});
    }
  }, []);

  return <>{children}</>;
};

export default i18n;
