import type { TipoComunicado } from "@/comunicados/organizar";
import type { TonoChip } from "@/components/Chip";

// ¿Qué? Qué tono de color lleva cada estado de soporte, cada prioridad y cada tipo de comunicado.
// ¿Para qué? Una sola regla para las tarjetas y los detalles, igual a la de la web (`SoporteTecnico.tsx`): «Nueva» ámbar, «En revisión»
//           azul, «Resuelta» verde; prioridad Alta roja, Media ámbar y Baja neutra; «Urgente» rojo; tipo de comunicado Informativo azul, Convocatoria morado, Mantenimiento ámbar y Reciclaje verde.
// ¿Impacto? Un valor que el backend agregue y que no esté aquí sale neutro, sin romper la pantalla.
export function tonoDeEstadoSoporte(estado: string): TonoChip {
  if (estado === "RESUELTA") return "exito";
  if (estado === "NUEVA") return "aviso";
  if (estado === "EN_REVISION") return "info";
  return "neutro";
}

export function tonoDePrioridad(prioridad: string): TonoChip {
  if (prioridad === "ALTA") return "peligro";
  if (prioridad === "MEDIA") return "aviso";
  return "neutro";
}

export function tonoDeTipoComunicado(tipo: TipoComunicado): TonoChip {
  if (tipo === "INFORMATIVO") return "info";
  if (tipo === "URGENTE") return "peligro";
  if (tipo === "CONVOCATORIA") return "morado";
  if (tipo === "MANTENIMIENTO") return "aviso";
  return "exito";
}

// ¿Qué? El color de la barra delgada que va a la izquierda de cada fila de comunicado, según su tipo (3 px, como en la web).
// ¿Para qué? Reconocer el tipo de lejos al recorrer la lista. No es la única señal: la fila lleva la etiqueta con ícono y nombre.
export function barraDeTipoComunicado(
  tipo: TipoComunicado,
  theme: { info: string; error: string; morado: string; warning: string; exito: string },
): string {
  const tono = tonoDeTipoComunicado(tipo);
  if (tono === "info") return theme.info;
  if (tono === "peligro") return theme.error;
  if (tono === "morado") return theme.morado;
  if (tono === "aviso") return theme.warning;
  return theme.exito;
}

// ¿Qué? El color de la banda de la izquierda de una tarjeta de soporte, según su prioridad.
// ¿Para qué? Ver la prioridad de lejos al recorrer la lista, como en la web. No es la única señal: la etiqueta lleva bandera y texto.
export function bandaDePrioridad(
  prioridad: string,
  theme: { peligro: string; warning: string; borderControl: string },
): string {
  if (prioridad === "ALTA") return theme.peligro;
  if (prioridad === "MEDIA") return theme.warning;
  return theme.borderControl;
}
