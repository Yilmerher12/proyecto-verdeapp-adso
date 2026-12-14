import { api } from "@/api/cliente";
import type { ArchivoADescargar } from "@/api/descargas";
import type { components } from "@/api/esquema-api";
import {
  mimeDelFormato,
  nombreArchivoHistorialAgenda,
  type EstadoAgenda,
  type FiltroDescarga,
  type FormatoDescarga,
  type ItemAgenda,
} from "@/agenda/reglas";
import type { Bloque } from "@/hooks/use-paginado";

// ¿Qué? Las llamadas al backend de la agenda de un conjunto (`/api/v1/conjunto-panel/mis-conjuntos/{id}/agenda`).
// ¿Para qué? Son las funciones de `fe/src/lib/conjuntoPanelApi.ts` para la agenda. Todas llevan el id del conjunto: la agenda es por
//           conjunto y solo la ve su administrador.
// ¿Impacto? Todas pasan por el cliente `api` (token de sesión y renovación). Un tema no tiene endpoint propio de lectura: el detalle
//           usa lo que trajo la lista.
const base = (idConjunto: string) => `/api/v1/conjunto-panel/mis-conjuntos/${idConjunto}/agenda`;

export type ConteoDescarga = components["schemas"]["ConteoDescargaResponse"];

// ¿Qué? Un bloque de temas, «Por tratar» o «Archivadas» (las archivadas tienen su propia dirección).
export const pedirAgenda =
  (idConjunto: string, vista: "pendientes" | "archivadas") =>
  async (limit: number, offset: number): Promise<Bloque<ItemAgenda>> => {
    const ruta = vista === "archivadas" ? `${base(idConjunto)}/archivadas` : base(idConjunto);
    const { data } = await api.get<{ items: ItemAgenda[]; total: number }>(ruta, {
      params: { limit, offset },
    });
    return data;
  };

export async function crearTema(
  idConjunto: string,
  tema: { texto: string; url_evidencia: string | null },
): Promise<ItemAgenda> {
  const { data } = await api.post<ItemAgenda>(base(idConjunto), tema);
  return data;
}

// ¿Qué? Archiva un tema o lo vuelve a «Por tratar» (es el mismo `PATCH` con el estado nuevo).
export async function cambiarEstadoTema(
  idConjunto: string,
  idTema: string,
  estado: EstadoAgenda,
): Promise<ItemAgenda> {
  const { data } = await api.patch<ItemAgenda>(`${base(idConjunto)}/${idTema}`, { estado });
  return data;
}

export async function eliminarTema(idConjunto: string, idTema: string): Promise<void> {
  await api.delete(`${base(idConjunto)}/${idTema}`);
}

// ¿Qué? Los parámetros del filtro de descarga: las fechas vacías no se mandan (sin límite).
const parametros = (filtro: FiltroDescarga) => ({
  estado: filtro.estado,
  desde: filtro.desde || undefined,
  hasta: filtro.hasta || undefined,
});

// ¿Qué? Cuántos temas saldrían con este filtro y cuál es el máximo por archivo (500).
// ¿Para qué? La hoja «Descargar» lo muestra antes de bajar («Se descargarán 12 temas») y avisa si pasa del máximo.
export async function contarHistorial(
  idConjunto: string,
  filtro: FiltroDescarga,
): Promise<ConteoDescarga> {
  const { data } = await api.get<ConteoDescarga>(`${base(idConjunto)}/historial/conteo`, {
    params: parametros(filtro),
  });
  return data;
}

// ¿Qué? Lo que `descargarYCompartir` necesita para bajar el historial en CSV o PDF.
export function archivoDelHistorial(
  idConjunto: string,
  nombreConjunto: string,
  filtro: FiltroDescarga,
  formato: FormatoDescarga,
  tituloDelMenu?: string,
): ArchivoADescargar {
  return {
    ruta: `${base(idConjunto)}/historial/${formato}`,
    params: parametros(filtro),
    nombre: nombreArchivoHistorialAgenda(nombreConjunto, filtro.desde, filtro.hasta, formato),
    mimeType: mimeDelFormato(formato),
    tituloDelMenu,
  };
}
