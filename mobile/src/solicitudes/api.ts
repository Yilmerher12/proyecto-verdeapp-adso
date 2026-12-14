import { api } from "@/api/cliente";
import type { Bloque } from "@/hooks/use-paginado";
import {
  parametrosDeSoporte,
  type EstadoSoporte,
  type FiltroEstado,
  type FiltroPrioridad,
  type PrioridadSoporte,
  type SolicitudDesvinculacion,
  type SoporteItem,
} from "@/solicitudes/reglas";

// ¿Qué? Las llamadas al backend de la bandeja «Solicitudes»: la lista de consultas de soporte, sus cambios (estado, prioridad y respuesta)
//       y las solicitudes de desvinculación con su respuesta (aprobar o rechazar).
// ¿Para qué? Son `listarSoporte` y `actualizarSoporte` de `novedadesEnviadasApi.ts`, y `listarSolicitudesDesvinculacion` y
//           `resolverSolicitudDesvinculacion` de `adminConjuntoApi.ts` de la web.
// ¿Impacto? Todas pasan por el cliente `api` (token de sesión y renovación). Un cambio de estado o de respuesta avisa al autor desde
//           el backend; la app no manda ninguna notificación por su cuenta.
const SOPORTE = "/api/v1/novedades-enviadas/soporte";
const DESVINCULACIONES = "/api/v1/admin-conjunto/solicitudes-desvinculacion";

// ¿Qué? Un bloque de consultas de soporte con sus filtros.
export const pedirSoporte =
  (estado: FiltroEstado, prioridad: FiltroPrioridad) =>
  async (limit: number, offset: number): Promise<Bloque<SoporteItem>> => {
    const { data } = await api.get<{ items: SoporteItem[]; total: number }>(SOPORTE, {
      params: { ...parametrosDeSoporte(estado, prioridad), limit, offset },
    });
    return data;
  };

// ¿Qué? Cambia el estado, la prioridad y/o la respuesta de una consulta. Escribir una respuesta sin mandar estado la deja «Resuelta» y
//       le avisa al autor (lo hace el backend).
export async function actualizarSoporte(
  id: string,
  cambios: { estado?: EstadoSoporte; prioridad?: PrioridadSoporte; respuesta?: string },
): Promise<void> {
  await api.patch(`${SOPORTE}/${id}`, cambios);
}

// ¿Qué? Todas las solicitudes de desvinculación pendientes (el backend no las pagina).
export async function pedirDesvinculaciones(): Promise<SolicitudDesvinculacion[]> {
  const { data } = await api.get<SolicitudDesvinculacion[]>(DESVINCULACIONES);
  return data;
}

// ¿Qué? Aprueba o rechaza una solicitud. El motivo solo se manda al rechazar y es obligatorio (el backend lo valida igual).
export async function resolverDesvinculacion(
  id: string,
  aprobar: boolean,
  motivoRechazo?: string,
): Promise<void> {
  await api.post(`${DESVINCULACIONES}/${id}/resolver`, {
    aprobar,
    motivo_rechazo: aprobar ? null : motivoRechazo?.trim() || null,
  });
}
