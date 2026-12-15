import type { TipoComunicado } from "@/comunicados/organizar";
import type { TonoChip } from "@/components/Chip";

// ¿Qué? Qué tono de color lleva cada estado de soporte, cada prioridad y cada tipo de comunicado.
// ¿Para qué? Una sola regla para las tarjetas y los detalles: «Resuelta» siempre es verde, «En revisión» ámbar, «Prioridad alta»
//           y «Urgente» rojo, y lo demás neutro.
// ¿Impacto? Un valor que el backend agregue y que no esté aquí sale neutro, sin romper la pantalla.
export function tonoDeEstadoSoporte(estado: string): TonoChip {
  if (estado === "RESUELTA") return "exito";
  if (estado === "EN_REVISION") return "aviso";
  return "neutro";
}

export function tonoDePrioridad(prioridad: string): TonoChip {
  if (prioridad === "ALTA") return "peligro";
  if (prioridad === "MEDIA") return "aviso";
  return "neutro";
}

export function tonoDeTipoComunicado(tipo: TipoComunicado): TonoChip {
  if (tipo === "URGENTE") return "peligro";
  if (tipo === "CONVOCATORIA") return "aviso";
  if (tipo === "RECICLAJE") return "exito";
  return "neutro";
}
