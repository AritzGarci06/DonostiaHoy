import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import es from "./locales/es/translation.json";
import eu from "./locales/eu/translation.json";
import en from "./locales/en/translation.json";

i18n.use(initReactI18next).init({
  resources: {
    es: { translation: es },
    eu: { translation: eu },
    en: { translation: en },
  },
  lng: "es",
  fallbackLng: "es",
  interpolation: { escapeValue: false },
});

export default i18n;
