import i18n from "@/i18n";

// ¿Qué? Escribe una fecha (un instante como `created_at`) en el formato del idioma de la app: día/mes/año en español
//       (12/12/2026) y mes/día/año en inglés (12/13/2026).
// ¿Para qué? Es `formatearFechaCreacion` de la web (fe/src/lib/dateFormat.ts). Una fecha escrita debe seguir el
//           idioma de la app, no el del teléfono: con la app en español y el teléfono en inglés no debe leerse «10/29/2026».
// ¿Impacto? Se muestra en la zona horaria del teléfono. `idioma` solo se pasa en las pruebas.
export function formatearFecha(iso: string, idioma: string = i18n.language): string {
  const locale = idioma.toLowerCase().startsWith("en") ? "en-US" : "es-CO";
  return new Date(iso).toLocaleDateString(locale);
}
