import { slugDeNombre } from "@/api/descargas";
import type { components } from "@/api/esquema-api";

// ¿Qué? Un tema de la agenda con `estado` reducido a sus dos valores («PENDIENTE» o «ARCHIVADA»).
// ¿Para qué? Es `ItemAgenda` de `fe/src/lib/conjuntoPanelApi.ts`. El backend lo manda como texto libre; así `switch` y las pestañas
//           saben todos los casos.
export type EstadoAgenda = "PENDIENTE" | "ARCHIVADA";
export type ItemAgenda = Omit<components["schemas"]["AgendaItemResponse"], "estado"> & {
  estado: EstadoAgenda;
};

// ¿Qué? Largo máximo del texto de un tema (el mismo que usa la web para este campo).
export const AGENDA_TEXTO_MAX_LENGTH = 1000;

// ¿Qué? Qué temas incluir en la descarga: todos, o solo los de una pestaña.
export type EstadoDescarga = "TODOS" | EstadoAgenda;
export type FormatoDescarga = "csv" | "pdf";
export type PeriodoDescarga = "TODO" | "ESTE_MES" | "MES_PASADO" | "PERSONALIZADO";
export type RangoFechas = { desde: string; hasta: string };
export type FiltroDescarga = { estado: EstadoDescarga } & RangoFechas;

const MIME: Record<FormatoDescarga, string> = { csv: "text/csv", pdf: "application/pdf" };
export const mimeDelFormato = (formato: FormatoDescarga): string => MIME[formato];

const dosDigitos = (n: number) => String(n).padStart(2, "0");

// ¿Qué? La fecha de hoy en Bogotá como «AAAA-MM-DD», sin importar la hora ni la zona del teléfono.
// ¿Para qué? Los rangos «Este mes» y «Mes pasado» se arman con la fecha de Bogotá, la misma con la que el backend cuenta los temas.
// ¿Impacto? Es `hoyEnBogota` de `fe/src/lib/periodosDescarga.ts`. A las 9 de la noche en Bogotá ya es «mañana» en UTC: usar UTC
//           correría el mes un día antes de tiempo.
export function hoyEnBogota(ahora: Date = new Date()): string {
  return ahora.toLocaleDateString("en-CA", { timeZone: "America/Bogota" });
}

// ¿Qué? El rango de fechas de un período: «Todo» no tiene límites (vacío), «Este mes» y «Mes pasado» van del primero al último día,
//       y «Personalizado» usa el que se eligió.
export function rangoDelPeriodo(
  periodo: PeriodoDescarga,
  personalizado: RangoFechas,
  hoy: string = hoyEnBogota(),
): RangoFechas {
  if (periodo === "PERSONALIZADO") return personalizado;
  if (periodo === "TODO") return { desde: "", hasta: "" };

  const [anioHoy, mesHoy] = hoy.split("-").map(Number);
  const primero = new Date(Date.UTC(anioHoy, mesHoy - 1 - (periodo === "MES_PASADO" ? 1 : 0), 1));
  const anio = primero.getUTCFullYear();
  const mes = primero.getUTCMonth() + 1;
  const ultimoDia = new Date(Date.UTC(anio, mes, 0)).getUTCDate();
  return {
    desde: `${anio}-${dosDigitos(mes)}-01`,
    hasta: `${anio}-${dosDigitos(mes)}-${dosDigitos(ultimoDia)}`,
  };
}

// ¿Qué? ¿El rango personalizado sirve? Hacen falta las dos fechas y «Hasta» no puede ser anterior a «Desde».
// ¿Para qué? El botón «Descargar» y el conteo esperan a que haya un rango válido. Las fechas «AAAA-MM-DD» se comparan como texto.
export const rangoPersonalizadoValido = ({ desde, hasta }: RangoFechas): boolean =>
  !!desde && !!hasta && hasta >= desde;

// ¿Qué? El nombre del archivo del historial: `historial-agenda-torres-del-sol-2026-12-01_2026-12-31.pdf`.
// ¿Para qué? Es `nombreArchivoHistorialAgenda` de la web (el mismo que arma el backend). Sin límites lleva «inicio» y «hoy».
export function nombreArchivoHistorialAgenda(
  nombreConjunto: string,
  desde: string,
  hasta: string,
  formato: FormatoDescarga,
): string {
  return `historial-agenda-${slugDeNombre(nombreConjunto)}-${desde || "inicio"}_${hasta || "hoy"}.${formato}`;
}
