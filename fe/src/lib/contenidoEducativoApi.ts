import axios from "axios";
import { API_BASE_URL } from "@/api/axios";
import type { components } from "@/types/esquemaApi";

// ¿Qué? Cliente HTTP dedicado a /api/v1/contenido-educativo.
// ¿Para qué? Centralizar las llamadas del catálogo educativo (RQF-004/RQF-010)
//           en un solo lugar, igual que el resto de los módulos de la app.
const API_BASE = `${API_BASE_URL}/api/v1/contenido-educativo`;

export type ContenidoEducativo = components["schemas"]["ContenidoEducativoResponse"];

export type ContenidoEducativoPayload = components["schemas"]["ContenidoEducativoCreate"];
export type EnvioContenido = components["schemas"]["EnvioContenidoResponse"];

export async function listarContenido(): Promise<ContenidoEducativo[]> {
  const { data } = await axios.get(API_BASE);
  return data;
}

// ¿Qué? Un módulo puntual — lo usa el Residente al abrir una recomendación
//       manual (RQF-013, Flujo C), y el panel del Admin del Sistema al armar la
//       vista previa en vivo con datos ya guardados.
export async function obtenerContenido(id: string): Promise<ContenidoEducativo> {
  const { data } = await axios.get(`${API_BASE}/${id}`);
  return data;
}

// ¿Qué? Lecciones vistas del Residente en sesión: los ids de los módulos que ya abrió.
export async function listarVistos(): Promise<string[]> {
  const { data } = await axios.get<components["schemas"]["VistosResponse"]>(`${API_BASE}/vistos`);
  return data.ids;
}

// ¿Qué? Marca como vistos los módulos que el Residente acaba de abrir y devuelve
//       todos los que lleva vistos. Es idempotente: repetirlo no cambia nada.
export async function listarPreguntas(
  id: string,
): Promise<components["schemas"]["PreguntaQuiz"][]> {
  const { data } = await axios.get(`${API_BASE}/${id}/preguntas`);
  return data;
}

export type PreguntaIntento = components["schemas"]["PreguntaIntento"];

export async function obtenerQuiz(id: string): Promise<components["schemas"]["QuizResponse"]> {
  const { data } = await axios.get(`${API_BASE}/${id}/quiz`);
  return data;
}

export async function enviarQuiz(
  id: string,
  respuestas: components["schemas"]["RespuestaQuiz"][],
): Promise<components["schemas"]["ResultadoQuizResponse"]> {
  const { data } = await axios.post(`${API_BASE}/${id}/quiz`, { respuestas });
  return data;
}

export async function listarEnvios(id: string): Promise<EnvioContenido[]> {
  const { data } = await axios.get(`${API_BASE}/${id}/envios`);
  return data;
}

export async function enviarContenido(id: string, conjuntos: string[]): Promise<EnvioContenido[]> {
  const { data } = await axios.post(`${API_BASE}/${id}/enviar`, { conjuntos });
  return data;
}

export async function crearContenido(
  payload: ContenidoEducativoPayload,
): Promise<ContenidoEducativo> {
  const { data } = await axios.post(API_BASE, payload);
  return data;
}

export async function editarContenido(
  id: string,
  payload: ContenidoEducativoPayload,
): Promise<ContenidoEducativo> {
  const { data } = await axios.put(`${API_BASE}/${id}`, payload);
  return data;
}

export async function eliminarContenido(id: string): Promise<void> {
  await axios.delete(`${API_BASE}/${id}`);
}

export type Repaso = components["schemas"]["RepasoResponse"];

/** Lecciones que pide repasar la última auditoría del conjunto y cuáles faltan. */
export async function obtenerRepaso(): Promise<Repaso> {
  const { data } = await axios.get(`${API_BASE}/repaso`);
  return data;
}
