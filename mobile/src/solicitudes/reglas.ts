import type { components } from "@/api/esquema-api";

// ¿Qué? Los tipos y las reglas de la bandeja «Solicitudes» del Administrador del Sistema: las consultas de soporte (con sus estados,
//       prioridades y filtros) y las solicitudes de desvinculación.
// ¿Para qué? Son `SoporteTecnico.tsx`, `novedadesEnviadasApi.ts` y `SolicitudesDesvinculacion.tsx` de la web. Los tipos salen del
//           backend (`components["schemas"]`), no se escriben a mano.
// ¿Impacto? Cambiar una regla de estados aquí cambia qué acciones ofrece cada consulta; el backend valida lo mismo, así que una regla
//           distinta solo produciría un error al enviar.
export type EstadoSoporte = components["schemas"]["EstadoNovedadEnviada"];
export type PrioridadSoporte = components["schemas"]["PrioridadNovedadEnviada"];
export type SoporteItem = components["schemas"]["SoporteItemResponse"] & {
  estado: EstadoSoporte;
  prioridad: PrioridadSoporte;
};
export type SolicitudDesvinculacion = components["schemas"]["SolicitudDesvinculacionResponse"];

// ¿Qué? Los dos filtros de la lista de Soporte. «Pendientes» es lo que trae el backend cuando no se le manda estado (nuevas y en
//       revisión); «Todas» es no filtrar por prioridad.
export type FiltroEstado = "PENDIENTES" | EstadoSoporte;
export type FiltroPrioridad = "TODAS" | PrioridadSoporte;
export const FILTROS_DE_ESTADO: FiltroEstado[] = ["PENDIENTES", "NUEVA", "EN_REVISION", "RESUELTA"];
export const FILTROS_DE_PRIORIDAD: FiltroPrioridad[] = ["TODAS", "ALTA", "MEDIA", "BAJA"];
export const PRIORIDADES: PrioridadSoporte[] = ["ALTA", "MEDIA", "BAJA"];

// ¿Qué? Largo máximo de la respuesta al autor y del motivo de un rechazo (los mismos del backend y de la web).
export const RESPUESTA_MAX_LENGTH = 1000;
export const MOTIVO_RECHAZO_MAX_LENGTH = 1000;

// ¿Qué? Los parámetros que se mandan al backend: solo lo que se eligió. «Pendientes» y «Todas» no se mandan.
export function parametrosDeSoporte(
  estado: FiltroEstado,
  prioridad: FiltroPrioridad,
): Record<string, string> {
  const params: Record<string, string> = {};
  if (estado !== "PENDIENTES") params.estado = estado;
  if (prioridad !== "TODAS") params.prioridad = prioridad;
  return params;
}

// ¿Qué? Los cambios de estado que se pueden ofrecer sobre una consulta, según el estado en que está.
// ¿Para qué? Es el menú de acciones de la web: una consulta nueva se puede pasar a revisión o resolver; una en revisión, resolver; y
//           una resuelta, reabrir (vuelve a revisión). «Responder» no es un cambio de estado: deja la consulta resuelta sola.
export type CambioDeEstado = "revision" | "resolver" | "reabrir";
export function cambiosDeEstado(estado: EstadoSoporte): CambioDeEstado[] {
  if (estado === "NUEVA") return ["revision", "resolver"];
  if (estado === "EN_REVISION") return ["resolver"];
  return ["reabrir"];
}

// ¿Qué? A qué estado lleva cada cambio.
export const ESTADO_DEL_CAMBIO: Record<CambioDeEstado, EstadoSoporte> = {
  revision: "EN_REVISION",
  resolver: "RESUELTA",
  reabrir: "EN_REVISION",
};

export const nombreDelAdministrador = (s: SolicitudDesvinculacion) =>
  `${s.nombre_administrador} ${s.apellidos_administrador}`.trim();
