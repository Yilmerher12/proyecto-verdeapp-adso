import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";
import type { Bloque } from "@/hooks/use-paginado";
import {
  parametrosDePuntos,
  type ComentarioPunto,
  type FiltroEstadoPunto,
  type PuntoAdmin,
  type ResumenPuntos,
} from "@/puntos/reglas";

type Crear = components["schemas"]["PuntoAcopioCreate"];
type Editar = components["schemas"]["PuntoAcopioUpdate"];

const RUTA = "/api/v1/admin/puntos-acopio";

// ¿Qué? Pide un bloque de los puntos de acopio, con los filtros de estado, localidad y búsqueda (GET /api/v1/admin/puntos-acopio).
// ¿Para qué? Es `listarPuntosAcopio` de la web. Los filtros viajan al servidor: con la lista paginada, filtrar en la app solo revisaría
//           las filas ya cargadas.
export const pedirPuntos =
  (estado: FiltroEstadoPunto, idLocalidad: number | null, busqueda: string) =>
  async (limit: number, offset: number): Promise<Bloque<PuntoAdmin>> => {
    const { data } = await api.get<{ items: PuntoAdmin[]; total: number }>(RUTA, {
      params: { limit, offset, ...parametrosDePuntos(estado, idLocalidad, busqueda) },
    });
    return data;
  };

// ¿Qué? Los conteos de TODOS los puntos (total, activos, de baja y las localidades que tienen puntos), sin filtros.
// ¿Para qué? Son el resumen de la cabecera, el número de cada pastilla y las opciones del filtro de localidad.
export async function pedirResumenPuntos(): Promise<ResumenPuntos> {
  const { data } = await api.get<ResumenPuntos>(`${RUTA}/resumen`);
  return data;
}

export async function crearPunto(datos: Crear): Promise<PuntoAdmin> {
  const { data } = await api.post<PuntoAdmin>(RUTA, datos);
  return data;
}

// ¿Qué? Edita un punto. Con `motivo_cambio` el backend deja ese texto como un comentario del punto.
export async function editarPunto(id: string, datos: Editar): Promise<PuntoAdmin> {
  const { data } = await api.put<PuntoAdmin>(`${RUTA}/${id}`, datos);
  return data;
}

// ¿Qué? Da de baja un punto: deja de verse para los demás roles, pero se puede reactivar (DELETE sin «/definitivo»).
export async function darDeBajaPunto(id: string): Promise<void> {
  await api.delete(`${RUTA}/${id}`);
}

export async function reactivarPunto(id: string): Promise<PuntoAdmin> {
  const { data } = await api.post<PuntoAdmin>(`${RUTA}/${id}/reactivar`, {});
  return data;
}

// ¿Qué? Borra el punto para siempre. No se puede deshacer.
export async function eliminarPuntoParaSiempre(id: string): Promise<void> {
  await api.delete(`${RUTA}/${id}/definitivo`);
}

export async function pedirComentarios(id: string): Promise<ComentarioPunto[]> {
  const { data } = await api.get<ComentarioPunto[]>(`${RUTA}/${id}/comentarios`);
  return data;
}

export async function agregarComentario(id: string, texto: string): Promise<ComentarioPunto> {
  const { data } = await api.post<ComentarioPunto>(`${RUTA}/${id}/comentarios`, { texto });
  return data;
}

// ¿Qué? Un aviso interno de «los puntos cambiaron» entre el formulario o el detalle y la lista, con el texto que la lista muestra
//       arriba («Punto de acopio creado.»).
// ¿Para qué? Al crear, editar, dar de baja, reactivar o eliminar, la lista y el resumen deben volver a pedirse y decir qué pasó. Es lo
//           mismo que `novedades/admin.ts`: en la app no existe `window`, por eso es una lista de funciones.
// ¿Impacto? La lista se suscribe en `puntos.tsx`; si no está abierta, el aviso se pierde y la lista pide al abrirse.
type Oyente = (mensaje: string | null) => void;
const oyentes = new Set<Oyente>();

export function avisarCambioDePuntos(mensaje: string | null = null): void {
  oyentes.forEach((oyente) => oyente(mensaje));
}

export function alCambiarPuntos(oyente: Oyente): () => void {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
}

// ¿Qué? El punto que se tocó en la lista, para que el detalle, la edición y los comentarios lo muestren sin pedirlo otra vez.
// ¿Para qué? El backend no tiene un endpoint para pedir un solo punto; la lista ya trae todos sus datos.
// ¿Impacto? Vive solo mientras la app está abierta: si la pantalla se abre sin pasar por la lista, no hay punto y se dice que ya no
//           está disponible.
const elegidos = new Map<string, PuntoAdmin>();

export function elegirPunto(punto: PuntoAdmin): void {
  elegidos.set(punto.id_punto_acopio, punto);
}

export function puntoElegido(id: string): PuntoAdmin | undefined {
  return elegidos.get(id);
}
