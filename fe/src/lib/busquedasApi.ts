/**
 * Archivo: lib/busquedasApi.ts
 * ¿Qué? Búsquedas sin resultado de «Aprende a reciclar» (issue #961).
 * ¿Impacto? El Residente las reporta; el Administrador del Sistema las lista, asigna o descarta.
 */
import axios from "axios";
import { API_BASE_URL } from "@/api/axios";
import type { components } from "@/types/esquemaApi";

const API_BASE = `${API_BASE_URL}/api/v1/busquedas-sin-resultado`;

export type Busqueda = components["schemas"]["BusquedaResponse"];
export type PaginaBusquedas = components["schemas"]["BusquedasResponse"];

export async function registrarBusqueda(palabra: string): Promise<void> {
  await axios.post(API_BASE, { palabra });
}

export async function listarBusquedas(limit: number, offset: number): Promise<PaginaBusquedas> {
  const { data } = await axios.get(API_BASE, { params: { limit, offset } });
  return data;
}

export async function asignarBusqueda(id: string, idContenido: string): Promise<void> {
  await axios.post(`${API_BASE}/${id}/asignar`, { id_contenido: idContenido });
}

export async function descartarBusqueda(id: string): Promise<void> {
  await axios.delete(`${API_BASE}/${id}`);
}
