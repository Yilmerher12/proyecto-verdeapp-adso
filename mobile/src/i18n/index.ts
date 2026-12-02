// ¿Qué? `use` de i18next se importa como `usarPlugin`.
// ¿Para qué? Es la función que conecta un plugin (aquí, react-i18next). Con el nombre `use`, eslint la
//           confunde con el hook `use` de React; y escribir `i18n.use(...)` da otra advertencia
//           (import/no-named-as-default-member). Con otro nombre no hace falta desactivar ninguna regla.
import i18n, { use as usarPlugin } from "i18next";
import { initReactI18next } from "react-i18next";

import en from "./locales/en.json";
import es from "./locales/es.json";
import { IDIOMAS, idiomaDelTelefono } from "./idioma";

// ¿Qué? Configuración central de i18next para la app. Equivale a fe/src/i18n.ts, sin el detector de
//       idioma del navegador (en el celular no hay navegador: el idioma lo da expo-localization).
// ¿Para qué? Que cada pantalla pida un texto por su clave (t("common.save")) y reciba el del idioma activo.
// ¿Impacto? Se importa una sola vez en _layout.tsx, antes de dibujar cualquier pantalla.
//           `initAsync: false` hace que i18next quede listo de inmediato: los textos ya están en memoria
//           y así la primera pantalla no sale con las claves en vez de los textos.
usarPlugin(initReactI18next).init({
  resources: {
    es: { translation: es },
    en: { translation: en },
  },
  lng: idiomaDelTelefono(),
  fallbackLng: IDIOMAS[0],
  supportedLngs: IDIOMAS,
  defaultNS: "translation",
  initAsync: false,
  interpolation: { escapeValue: false },
});

export default i18n;
