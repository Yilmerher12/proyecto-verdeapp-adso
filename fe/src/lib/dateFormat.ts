/**
 * Archivo: lib/dateFormat.ts
 * Descripción: Formato de fechas compartido por toda la app.
 * ¿Para qué? Issue #275 — el mismo cálculo (con su lógica de zona horaria)
 *           estaba copiado letra por letra en AdminNovedadesPage.tsx y
 *           AdminConjuntoComunicadosPage.tsx, y otras 5 pantallas más
 *           formateaban "created_at" cada una a su manera. Centralizarlo
 *           aquí evita que la misma clase de dato se vea distinto según
 *           la pantalla.
 */

import i18n from "i18next";

// ¿Qué? El formato de fecha que corresponde al idioma ELEGIDO EN LA APP: español → "es-CO" (día/mes/año, 29/10/2026) e inglés →
//       "en-US" (mes/día/año, 10/29/2026).
// ¿Para qué? Issue #633 — antes las fechas se escribían con `toLocaleDateString()` sin idioma, que usa el del NAVEGADOR: con la app
//           en español y Chrome en inglés se leía "10/29/2026". Una fecha escrita debe seguir el idioma de la app, no el del navegador.
// ¿Impacto? Si i18next aún no se inicializó (en las pruebas) se usa español, el idioma por defecto de la app. Las pantallas que
//           llaman a formatearFechaUTC / formatearFechaCreacion cambian solas.
export function localeDeFechas(idioma: string | undefined = i18n.language): string {
  return idioma?.toLowerCase().startsWith("en") ? "en-US" : "es-CO";
}

// ¿Qué? Muestra la fecha en UTC, no en la zona horaria del navegador.
// ¿Para qué? Para Convocatoria, el backend calcula la expiración como
//           "medianoche UTC del día siguiente al evento" — si se muestra
//           en hora local de Bogotá (UTC-5), esa medianoche UTC cae la
//           noche ANTERIOR en hora local, y la fecha mostrada retrocede
//           un día respecto a la que el admin realmente eligió.
export function formatearFechaUTC(iso: string, idioma?: string): string {
  return new Date(iso).toLocaleDateString(localeDeFechas(idioma), { timeZone: "UTC" });
}

// ¿Qué? "created_at" es un instante real (con hora), no una fecha elegida a
//       mano como "fecha_expiracion" — se muestra en la zona horaria del
//       navegador, sin el truco de UTC de formatearFechaUTC.
export function formatearFechaCreacion(iso: string, idioma?: string): string {
  return new Date(iso).toLocaleDateString(localeDeFechas(idioma));
}

// ¿Qué? La fecha elegida en un campo de fecha (YYYY-MM-DD) escrita con el mes en palabras: "20 de noviembre de 2026" /
//       "November 20, 2026". Devuelve "" si el campo está vacío o la fecha no es válida.
// ¿Para qué? Issue #633 — el campo `<input type="date">` lo dibuja el navegador con SU idioma y la página no puede cambiarlo: la
//           frase de abajo quita la duda (¿es 3 de noviembre o 11 de marzo?) sin importar el idioma del navegador.
// ¿Impacto? Cuenta de calendario en UTC (la fecha ya viene elegida), igual que formatearFechaUTC.
export function fechaEnPalabras(fechaIso: string, idioma?: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaIso)) return "";
  const [y, m, d] = fechaIso.split("-").map(Number);
  const fecha = new Date(Date.UTC(y, m - 1, d));
  if (Number.isNaN(fecha.getTime()) || fecha.getUTCMonth() !== m - 1) return "";
  return fecha.toLocaleDateString(localeDeFechas(idioma), {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

// ¿Qué? Igual que formatearFechaUTC, pero en formato YYYY-MM-DD (lo que
//       espera un <input type="date">) — se usa para precargar la fecha
//       de expiración actual al abrir un formulario de edición, con el
//       mismo criterio de UTC para no mostrar un día distinto al real.
export function isoToDateInputUTC(iso: string): string {
  const d = new Date(iso);
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

// ¿Qué? El lunes (en UTC) de la semana que contiene esta fecha, en formato
//       YYYY-MM-DD. Son cuentas de calendario: sirve para moverse entre lunes
//       ya elegidos, no para saber qué semana es "hoy" en Colombia (para eso,
//       lunesBogota).
// ¿Para qué? El panel de "Calificaciones por conjunto" navega semana a
//           semana; este lunes es justo lo que se manda como parámetro
//           (GET /auditorias-conjunto/admin?lunes=, RQF-009).
export function lunesUTC(fecha: Date = new Date()): string {
  const dia = fecha.getUTCDay(); // 0 domingo .. 6 sábado
  const offset = (dia + 6) % 7; // lunes = 0 días de diferencia
  const lunes = new Date(
    Date.UTC(fecha.getUTCFullYear(), fecha.getUTCMonth(), fecha.getUTCDate() - offset),
  );
  return isoToDateInputUTC(lunes.toISOString());
}

// ¿Qué? El lunes de la semana en curso EN HORA DE BOGOTÁ (UTC-5, sin horario de
//       verano), en formato YYYY-MM-DD. Se resta el desfase al instante y luego se
//       usa lunesUTC, que solo hace cuentas de calendario.
// ¿Para qué? El backend corta la semana de las auditorías en hora de Bogotá (issue
//           #486): el domingo a las 9:00 p. m. en Bogotá ya es lunes en UTC, y con
//           lunesUTC() la pantalla del Admin del Sistema daría por empezada la semana
//           siguiente cinco horas antes que el servidor.
// ¿Impacto? Es solo para decidir "cuál es la semana de hoy". Navegar de una semana a otra
//           sigue siendo cuenta de calendario (lunesUTC con fechas ya elegidas).
const DESFASE_BOGOTA_MS = -5 * 60 * 60 * 1000;
export function lunesBogota(ahora: Date = new Date()): string {
  return lunesUTC(new Date(ahora.getTime() + DESFASE_BOGOTA_MS));
}

// ¿Qué? El día (YYYY-MM-DD) que marcaba el reloj de Bogotá en ese instante.
// ¿Para qué? Filtrar las auditorías "desde / hasta" con el mismo día con que el backend
//           las asigna a una semana (hora de Bogotá), no con el del navegador.
// ¿Impacto? Una auditoría del domingo a las 9:00 p. m. en Bogotá es lunes en UTC: sin este
//           desfase, el filtro "hasta el domingo" la dejaría por fuera.
export function fechaBogota(iso: string): string {
  return isoToDateInputUTC(new Date(new Date(iso).getTime() + DESFASE_BOGOTA_MS).toISOString());
}

// ¿Qué? El domingo que le corresponde a un lunes dado (mismo par que usa
//       el backend para el límite superior de la semana).
export function domingoDeLunesUTC(lunesIso: string): Date {
  const [y, m, d] = lunesIso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + 6));
}

// ¿Qué? "14 sep" — día y mes corto de una fecha de calendario (YYYY-MM-DD),
//       en el idioma pedido. Se calcula en UTC a propósito: la fecha ya viene
//       elegida (el lunes de una semana de Bogotá), no es un instante que haya
//       que convertir de zona horaria.
// ¿Para qué? Rotular las semanas del desempeño ("14 sep al 20 sep", issue #487).
export function formatearDiaMes(fechaIso: string, locale?: string): string {
  const [y, m, d] = fechaIso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

const MESES_CORTOS = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
];

// ¿Qué? "14–20 sep" o, si la semana cruza de mes, "28 ago – 3 sep".
export function rangoSemanaUTC(lunesIso: string): string {
  const [, m1Str, d1Str] = lunesIso.split("-");
  const m1 = Number(m1Str),
    d1 = Number(d1Str);
  const domingo = domingoDeLunesUTC(lunesIso);
  const m2 = domingo.getUTCMonth();
  const d2 = domingo.getUTCDate();
  if (m1 - 1 === m2) return `${d1}–${d2} ${MESES_CORTOS[m2]}`;
  return `${d1} ${MESES_CORTOS[m1 - 1]} – ${d2} ${MESES_CORTOS[m2]}`;
}

// ¿Qué? Issue #618 — cuentas de calendario con meses ("YYYY-MM"), para el modo Mes del periodo de Calificaciones.
//       Como las de las semanas, trabajan en UTC sobre fechas ya elegidas: no convierten zonas horarias.
export function mesBogota(ahora: Date = new Date()): string {
  return fechaBogota(ahora.toISOString()).slice(0, 7);
}

export function moverMes(mes: string, delta: number): string {
  const [y, m] = mes.split("-").map(Number);
  return isoToDateInputUTC(new Date(Date.UTC(y, m - 1 + delta, 1)).toISOString()).slice(0, 7);
}

// ¿Qué? Primer y último día del mes (YYYY-MM-DD), que es lo que se manda como desde/hasta.
export function rangoDeMes(mes: string): { desde: string; hasta: string } {
  const [y, m] = mes.split("-").map(Number);
  return {
    desde: isoToDateInputUTC(new Date(Date.UTC(y, m - 1, 1)).toISOString()),
    hasta: isoToDateInputUTC(new Date(Date.UTC(y, m, 0)).toISOString()),
  };
}

// ¿Qué? "septiembre de 2026" / "September 2026" según el idioma.
export function etiquetaMes(mes: string, locale?: string): string {
  const [y, m] = mes.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString(locale, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}
