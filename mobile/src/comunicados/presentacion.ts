import type { NombreDeIcono } from "@/desempeno/niveles";
import type { TipoComunicado } from "@/comunicados/organizar";

// ¿Qué? El ícono de cada tipo de comunicado (iPhone y Android).
// ¿Para qué? El tipo se reconoce por su nombre Y su ícono, nunca solo por el color: Urgente lleva el triángulo de alerta.
export const ICONO_TIPO: Record<TipoComunicado, NombreDeIcono> = {
  INFORMATIVO: { ios: "info.circle", android: "info" },
  URGENTE: { ios: "exclamationmark.triangle", android: "warning" },
  CONVOCATORIA: { ios: "person.3", android: "groups" },
  MANTENIMIENTO: { ios: "wrench", android: "build" },
  RECICLAJE: { ios: "arrow.3.trianglepath", android: "recycling" },
};
