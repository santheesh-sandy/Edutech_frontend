import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./locales/en.json";
import { SUPPORTED_LANGUAGES, DEFAULT_LANGUAGE, LANGUAGE_STORAGE_KEY } from "./languages";

// Storage can throw (private browsing, blocked site data); never let that break the page
const readSavedLanguage = () => {
  try {
    return window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
  } catch {
    return null;
  }
};

const saveLanguage = (langCode) => {
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, langCode);
  } catch {
    // Preference just won't persist
  }
};

const isSupported = (code) => SUPPORTED_LANGUAGES.some((l) => l.code === code);

// English ships with the app; other languages are fetched only when selected
i18n.use(initReactI18next).init({
  resources: { [DEFAULT_LANGUAGE]: { translation: en } },
  lng: DEFAULT_LANGUAGE,
  fallbackLng: DEFAULT_LANGUAGE,
  partialBundledLanguages: true,
  interpolation: {
    escapeValue: false, // React already safeguards from XSS
  },
  react: {
    useSuspense: false,
  },
});

// Apply document language and text direction attributes
export const applyLanguageAttributes = (langCode) => {
  if (typeof document === "undefined") return;
  const langObj = SUPPORTED_LANGUAGES.find((l) => l.code === langCode) || { dir: "ltr" };
  document.documentElement.setAttribute("lang", langCode);
  document.documentElement.setAttribute("dir", langObj.dir || "ltr");
};

// Switch language, loading its translations first if needed
export async function changeLanguage(code) {
  const langCode = isSupported(code) ? code : DEFAULT_LANGUAGE;
  if (!i18n.hasResourceBundle(langCode, "translation")) {
    const { resources } = await import("./resources");
    i18n.addResourceBundle(langCode, "translation", resources[langCode].translation, true, true);
  }
  await i18n.changeLanguage(langCode);
  saveLanguage(langCode);
}

// Keep <html lang/dir> in sync with the active language
i18n.on("languageChanged", applyLanguageAttributes);
applyLanguageAttributes(DEFAULT_LANGUAGE);

// Restore a previously chosen language
const savedLanguage = typeof window !== "undefined" ? readSavedLanguage() : null;
if (savedLanguage && savedLanguage !== DEFAULT_LANGUAGE && isSupported(savedLanguage)) {
  changeLanguage(savedLanguage).catch(() => {});
}

export default i18n;
