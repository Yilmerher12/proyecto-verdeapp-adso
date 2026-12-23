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

// ¿Qué? Como `formatearFecha`, con la hora y los minutos: «5/12/2026, 10:00 a. m.».
// ¿Para qué? Las notas internas de un punto: dos notas del mismo día se distinguen por la hora (issue #900).
export function formatearFechaHora(iso: string, idioma: string = i18n.language): string {
  const locale = idioma.toLowerCase().startsWith("en") ? "en-US" : "es-CO";
  return new Date(iso).toLocaleString(locale, {
    day: "numeric",
    month: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

// ¿Qué? El domingo que le corresponde a un lunes dado («2026-12-07» → 13 de diciembre), en UTC.
// ¿Para qué? Rotular las semanas del desempeño («7 dic al 13 dic»). El lunes viene como fecha de calendario (la semana de
//           Bogotá que contó el backend), no como un instante: no se convierte de zona horaria.
export function domingoDeLunesUTC(lunesIso: string): Date {
  const [y, m, d] = lunesIso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + 6));
}

// ¿Qué? «7 dic» o «Dec 7»: día y mes corto de una fecha de calendario (YYYY-MM-DD), en el idioma de la app.
// ¿Impacto? Se calcula en UTC a propósito (ver domingoDeLunesUTC). `idioma` solo se pasa en las pruebas.
export function formatearDiaMes(fechaIso: string, idioma: string = i18n.language): string {
  const locale = idioma.toLowerCase().startsWith("en") ? "en-US" : "es-CO";
  const [y, m, d] = fechaIso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

// ¿Qué? Una fecha «AAAA-MM-DD» elegida en un calendario, completa: «sáb, 26 de dic de 2026».
// ¿Para qué? En un campo de formulario «26 dic» no deja ver el año, y un comunicado puede vencer hasta 365 días después (issue #904).
export function formatearFechaCompleta(fechaIso: string, idioma: string = i18n.language): string {
  const locale = idioma.toLowerCase().startsWith("en") ? "en-US" : "es-CO";
  const [y, m, d] = fechaIso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}
