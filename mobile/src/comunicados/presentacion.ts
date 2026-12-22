import type { TipoComunicado } from "@/comunicados/organizar";
import { Info, Recycle, TriangleAlert, Users, Wrench, type LucideIcon } from "lucide-react-native";

// ¿Qué? El ícono de cada tipo de comunicado (iPhone y Android).
// ¿Para qué? El tipo se reconoce por su nombre Y su ícono, nunca solo por el color: Urgente lleva el triángulo de alerta.
export const ICONO_TIPO: Record<TipoComunicado, LucideIcon> = {
  INFORMATIVO: Info,
  URGENTE: TriangleAlert,
  CONVOCATORIA: Users,
  MANTENIMIENTO: Wrench,
  RECICLAJE: Recycle,
};
