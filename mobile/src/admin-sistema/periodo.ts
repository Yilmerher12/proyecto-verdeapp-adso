// ¿Qué? El periodo de las calificaciones: una semana (lunes a domingo), un mes o un rango, en fechas de Bogotá.
import { domingoDeLunesUTC } from "@/fechas/formato";

const DIA = 24 * 60 * 60 * 1000;

export function sumarDias(fecha: string, dias: number): string {
  return new Date(Date.parse(`${fecha}T00:00:00Z`) + dias * DIA).toISOString().slice(0, 10);
}

export const domingoDe = (lunes: string) => domingoDeLunesUTC(lunes).toISOString().slice(0, 10);

export function sumarMeses(mes: string, meses: number): string {
  const [y, m] = mes.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + meses, 1)).toISOString().slice(0, 7);
}

export function rangoDeMes(mes: string) {
  return { desde: `${mes}-01`, hasta: sumarDias(`${sumarMeses(mes, 1)}-01`, -1) };
}

// ¿Qué? Hoy en Bogotá (UTC-5, sin horario de verano).
export const hoyBogota = () => new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString().slice(0, 10);
