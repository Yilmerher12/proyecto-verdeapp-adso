import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";
import type { Bloque } from "@/hooks/use-paginado";
import type { FiltroAlcance, NovedadAdmin } from "@/novedades/reglas";
import { parametrosDeNovedades } from "@/novedades/reglas";

type Crear = components["schemas"]["CrearNovedadRequest"];
type Editar = components["schemas"]["EditarNovedadRequest"];

const RUTA = "/api/v1/novedades";

// ¿Qué? Pide un bloque de las novedades del Administrador del Sistema, activas y, si se pide, también archivadas
//       (GET /api/v1/novedades/todas).
// ¿Para qué? Es `listarTodasLasNovedades` de la web. Los filtros viajan al servidor: con la lista paginada, filtrar en la app solo
//           revisaría las 20 filas ya cargadas.
export const pedirNovedadesAdmin =
  (alcance: FiltroAlcance, verArchivadas: boolean, busqueda: string) =>
  async (limit: number, offset: number): Promise<Bloque<NovedadAdmin>> => {
    const { data } = await api.get<{ items: NovedadAdmin[]; total: number }>(`${RUTA}/todas`, {
      params: { limit, offset, ...parametrosDeNovedades(alcance, verArchivadas, busqueda) },
    });
    return data;
  };

// ¿Qué? Publica una novedad. `conjuntos` vacío = todos los conjuntos.
export async function crearNovedad(datos: Crear): Promise<NovedadAdmin> {
  const { data } = await api.post<NovedadAdmin>(RUTA, datos);
  return data;
}

// ¿Qué? Edita el texto, el adjunto, el video y la fecha. A propósito no lleva el rol ni los conjuntos: a quién llega una novedad se
//       decide al publicarla y no se cambia después (el backend no lo permite).
// ¿Impacto? Devuelve la novedad ya cambiada, para que el detalle la muestre sin volver a pedirla.
export async function editarNovedad(id: string, datos: Editar): Promise<NovedadAdmin> {
  const { data } = await api.patch<NovedadAdmin>(`${RUTA}/${id}`, datos);
  return data;
}

// ¿Qué? Archiva una novedad: deja de verse para todos. No existe «desarchivar».
// ¿Impacto? Es un POST (el issue decía PATCH: era un error del texto, el backend y la web usan POST).
export async function archivarNovedad(id: string): Promise<void> {
  await api.post(`${RUTA}/${id}/archivar`, {});
}

// ¿Qué? Un aviso interno de «las novedades cambiaron» entre el formulario o el detalle y la lista, con el texto que la lista muestra
//       arriba («Novedad publicada.»).
// ¿Para qué? Al publicar, editar o archivar, la lista debe volver a pedir desde el principio y decir qué pasó. Es lo mismo que
//           `comunicados/admin.ts`: en la app no existe `window`, por eso es una lista de funciones.
// ¿Impacto? La lista se suscribe en `novedades.tsx`; si no está abierta, el aviso se pierde y la lista pide al abrirse.
type Oyente = (mensaje: string | null) => void;
const oyentes = new Set<Oyente>();

export function avisarCambioDeNovedades(mensaje: string | null = null): void {
  oyentes.forEach((oyente) => oyente(mensaje));
}

export function alCambiarNovedades(oyente: Oyente): () => void {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
}

// ¿Qué? La novedad que se tocó en la lista, para que el detalle (y la edición) la muestren sin pedirla otra vez.
// ¿Para qué? El backend no tiene un endpoint para pedir una sola novedad; la lista ya trae todos sus datos.
// ¿Impacto? Vive solo mientras la app está abierta: si la pantalla se abre sin pasar por la lista, no hay novedad y se dice que ya no
//           está disponible.
const elegidas = new Map<string, NovedadAdmin>();

export function elegirNovedad(novedad: NovedadAdmin): void {
  elegidas.set(novedad.id_novedad, novedad);
}

export function novedadElegida(id: string): NovedadAdmin | undefined {
  return elegidas.get(id);
}
