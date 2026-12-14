import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";
import {
  ENDPOINT_POR_PESTANA,
  parametrosDeUsuarios,
  type FiltroUsuarios,
  type PestanaUsuarios,
  type Usuario,
} from "@/admin-sistema/reglas";
import type { Bloque } from "@/hooks/use-paginado";

// ¿Qué? Las llamadas al backend del Inicio del Administrador del Sistema: las tres listas de usuarios, sus totales, la ficha de un
//       usuario, activar o desactivar una cuenta y cuántas solicitudes hay pendientes.
// ¿Para qué? Son `adminUsuariosApi.ts` y lo que `AdminDashboard.tsx` pide con `axios` en la web, juntas en un solo lugar.
// ¿Impacto? Todas pasan por el cliente `api` (token de sesión y renovación). El correo viaja en la dirección: se codifica con
//           `encodeURIComponent` para que un `+` o un `@` no cambien la dirección.
const BASE = "/api/v1/admin";

// ¿Qué? Un bloque de usuarios de una pestaña, con sus filtros.
export const pedirUsuarios =
  (pestana: PestanaUsuarios, filtro: FiltroUsuarios) =>
  async (limit: number, offset: number): Promise<Bloque<Usuario>> => {
    const { data } = await api.get<{ items: Usuario[]; total: number }>(
      `${BASE}/${ENDPOINT_POR_PESTANA[pestana]}`,
      { params: { ...parametrosDeUsuarios(pestana, filtro), limit, offset } },
    );
    return data;
  };

// ¿Qué? Cuántos usuarios hay en una pestaña (o cuántos están inactivos), sin traer ninguno.
// ¿Para qué? Los tres totales de arriba y el número de «Inactivos». Es lo que hace la web: pedir 1 solo elemento y leer su `total`;
//           no hace falta un endpoint nuevo.
export async function contarUsuarios(
  pestana: PestanaUsuarios,
  soloInactivos = false,
): Promise<number> {
  const { data } = await api.get<{ total: number }>(`${BASE}/${ENDPOINT_POR_PESTANA[pestana]}`, {
    params: { limit: 1, ...(soloInactivos ? { habilitado: false } : {}) },
  });
  return data.total;
}

// ¿Qué? Los datos propios de cada rol que trae la ficha (conjunto y unidad del residente, asociación del reciclador, conjuntos del
//       administrador). El backend los manda como un diccionario libre; se reducen a lo que la web lee.
export type DetallePerfil = {
  conjunto?: string;
  localidad?: string | null;
  torre?: string;
  apto?: string;
  asociacion?: string | null;
  mostrar_contacto_directorio?: boolean;
  conjuntos?: string[];
};
export type PerfilUsuario = Omit<components["schemas"]["PerfilUsuarioAdminResponse"], "detalle"> & {
  detalle: DetallePerfil;
};

export async function pedirPerfil(correo: string): Promise<PerfilUsuario> {
  const { data } = await api.get<PerfilUsuario>(`${BASE}/usuarios/${encodeURIComponent(correo)}`);
  return data;
}

// ¿Qué? Activa o desactiva una cuenta. El motivo es opcional y solo se manda al desactivar.
export async function cambiarHabilitado(
  correo: string,
  habilitado: boolean,
  motivo?: string,
): Promise<void> {
  await api.patch(`${BASE}/usuarios/${encodeURIComponent(correo)}/habilitado`, {
    habilitado,
    ...(motivo?.trim() ? { motivo: motivo.trim() } : {}),
  });
}

// ¿Qué? Cuántas solicitudes tiene pendientes el administrador: consultas de soporte nuevas o en revisión más solicitudes de
//       desvinculación.
// ¿Para qué? La franja «Tienes N solicitudes pendientes» del Inicio. Es `useSolicitudesPendientes` de la web: pide 1 consulta de soporte
//           para leer su total y la lista de desvinculaciones para contarla.
// ¿Impacto? Si una de las dos peticiones falla, falla todo y el Inicio no muestra la franja (mejor sin aviso que con un número a medias).
export async function contarSolicitudesPendientes(): Promise<number> {
  const [soporte, desvinculaciones] = await Promise.all([
    api.get<{ total: number }>("/api/v1/novedades-enviadas/soporte", {
      params: { limit: 1, offset: 0 },
    }),
    api.get<unknown[]>("/api/v1/admin-conjunto/solicitudes-desvinculacion"),
  ]);
  return soporte.data.total + desvinculaciones.data.length;
}

// ¿Qué? Invita a una persona a administrar uno o varios conjuntos: le llega un correo para aceptar y, cuando acepta, queda asignada.
// ¿Para qué? Es `invitarAdministradorConjunto` de la web (`POST /admin-conjunto/invitar`).
export async function invitarAdministrador(correo: string, idsConjuntos: string[]): Promise<void> {
  await api.post("/api/v1/admin-conjunto/invitar", {
    correo_electronico: correo.trim(),
    ids_conjuntos: idsConjuntos,
  });
}

// ¿Qué? Un administrador de conjunto ya existente, con los conjuntos que administra hoy.
export type AdministradorResumen = components["schemas"]["AdministradorConjuntoResumenResponse"];

// ¿Qué? Busca administradores de conjunto por nombre, apellidos o correo.
// ¿Para qué? Es `buscarAdministradoresConjunto` de la web (`GET /admin-conjunto/listar`): el primer paso de «Asignar conjunto».
export async function buscarAdministradores(texto: string): Promise<AdministradorResumen[]> {
  const { data } = await api.get<AdministradorResumen[]>("/api/v1/admin-conjunto/listar", {
    params: { query: texto },
  });
  return data;
}

// ¿Qué? Vincula un conjunto que no tiene administrador a un administrador que ya existe.
// ¿Para qué? Es `asignarConjuntoAdicional` de la web (`POST /admin-conjunto/asignar-conjunto-adicional`): de a UN conjunto por vez.
export async function asignarConjuntoAdicional(
  idAdministrador: string,
  idConjunto: string,
): Promise<void> {
  await api.post("/api/v1/admin-conjunto/asignar-conjunto-adicional", {
    id_administrador: idAdministrador,
    id_conjunto_residencial: idConjunto,
  });
}
