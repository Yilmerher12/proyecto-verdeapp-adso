import { getLocales } from "expo-localization";

// ¿Qué? Los idiomas que soporta la app. El primero es el idioma por defecto.
// ¿Para qué? Es la misma lista de la web (fe/src/i18n.ts): español por defecto e inglés.
// ¿Impacto? Para agregar un tercer idioma hay que sumarlo aquí y crear su archivo en locales/.
export const IDIOMAS = ["es", "en"] as const;
export type Idioma = (typeof IDIOMAS)[number];

// ¿Qué? Devuelve el idioma de la app según el idioma principal del teléfono.
// ¿Para qué? En la web el idioma lo detecta el navegador; en el celular se le pregunta al teléfono.
// ¿Impacto? Si el teléfono está en un idioma no soportado (francés, por ejemplo) o no informa el
//           idioma (languageCode es null), se usa español, igual que fallbackLng en la web.
export function idiomaDelTelefono(): Idioma {
  const codigo = getLocales()[0].languageCode;
  return IDIOMAS.find((idioma) => idioma === codigo) ?? IDIOMAS[0];
}
