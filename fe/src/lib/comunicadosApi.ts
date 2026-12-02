import axios from "axios";
import { API_BASE_URL } from "@/api/axios";
import type { components } from "@/types/esquemaApi";

// ¿Qué? Cliente HTTP dedicado a los endpoints de /api/v1/comunicados (RQF-014).
const API_BASE = `${API_BASE_URL}/api/v1/comunicados`;

export type TipoComunicado =
  "INFORMATIVO" | "URGENTE" | "CONVOCATORIA" | "MANTENIMIENTO" | "RECICLAJE";
export type DestinatariosComunicado = "RESIDENTES" | "RECICLADORES" | "AMBOS";
// ¿Qué? Issue #632: la lista del admin se pide por pestaña, "Vigentes" o "Vencidos" (el servidor filtra).
export type VigenciaComunicado = "VIGENTES" | "VENCIDOS";

// ¿Qué? Tipo generado de be/openapi.json (ComunicadoResponse), con `tipo` y `destinatarios` reducidos a sus
//       valores conocidos.
// ¿Para qué? El backend declara los dos como texto cualquiera (`str`), pero solo guarda estos valores; la
//           pantalla indexa tablas de colores y de textos por `tipo` y necesita la lista cerrada.
// ¿Impacto? Es lo único que se sobreescribe: el resto de campos sigue saliendo del esquema generado.
export type Comunicado = Omit<
  components["schemas"]["ComunicadoResponse"],
  "tipo" | "destinatarios"
> & {
  tipo: TipoComunicado;
  destinatarios: DestinatariosComunicado;
};

export interface CrearComunicadoPayload {
  id_conjunto_residencial: string;
  destinatarios: DestinatariosComunicado;
  tipo: TipoComunicado;
  texto: string;
  url_adjunto?: string | null;
  fecha_evento?: string | null;
  fecha_expiracion?: string | null;
}

export interface EditarComunicadoPayload {
  tipo: TipoComunicado;
  texto: string;
  url_adjunto?: string | null;
  fecha_evento?: string | null;
  fecha_expiracion?: string | null;
}

// ¿Qué? Admin Conjunto — HU-027.
export async function crearComunicado(datos: CrearComunicadoPayload): Promise<Comunicado> {
  const { data } = await axios.post(API_BASE, datos);
  return data;
}

export type PaginaDeComunicados = Omit<
  components["schemas"]["PaginaDeComunicadosResponse"],
  "items"
> & {
  items: Comunicado[];
};

// ¿Qué? Admin Conjunto — todo lo que ha publicado, en todos sus conjuntos.
// ¿Para qué? Issue #11 — pedido de a páginas (limit/offset), igual que
//           listarTodasLasNovedades (issue #227).
export async function listarMisComunicados(
  limit: number,
  offset: number,
  vigencia?: VigenciaComunicado,
): Promise<PaginaDeComunicados> {
  const { data } = await axios.get(`${API_BASE}/mis-comunicados`, {
    params: { limit, offset, vigencia },
  });
  return data;
}

// ¿Qué? Admin Conjunto — HU-029.
export async function editarComunicado(
  idComunicado: string,
  datos: EditarComunicadoPayload,
): Promise<Comunicado> {
  const { data } = await axios.patch(`${API_BASE}/${idComunicado}`, datos);
  return data;
}

// ¿Qué? Admin Conjunto — HU-030.
export async function eliminarComunicado(idComunicado: string) {
  const { data } = await axios.delete(`${API_BASE}/${idComunicado}`);
  return data;
}

// ¿Qué? Residente/Reciclador — HU-028.
export async function verFeedComunicados(): Promise<Comunicado[]> {
  const { data } = await axios.get(`${API_BASE}/feed`);
  return data;
}
