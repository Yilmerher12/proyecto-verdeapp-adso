/**
 * Archivo: lib/categoriasApi.ts
 * ¿Qué? Categorías del contenido educativo (issue #959): nombre, frase, portada y orden viven en la base de datos.
 * ¿Para qué? Antes estaban escritas en el código, buscadas por el nombre exacto de la categoría.
 */
import axios from "axios";
import { API_BASE_URL } from "@/api/axios";
import type { components } from "@/types/esquemaApi";

const API_BASE = `${API_BASE_URL}/api/v1/categorias-educativas`;

export type Categoria = components["schemas"]["CategoriaEducativaResponse"];
export type CategoriaPayload = components["schemas"]["CategoriaEducativaEntrada"];

export async function listarCategorias(): Promise<Categoria[]> {
  const { data } = await axios.get(API_BASE);
  return data;
}

export async function guardarCategoria(payload: CategoriaPayload, id?: string): Promise<Categoria> {
  const { data } = id
    ? await axios.put(`${API_BASE}/${id}`, payload)
    : await axios.post(API_BASE, payload);
  return data;
}

export async function eliminarCategoria(id: string): Promise<void> {
  await axios.delete(`${API_BASE}/${id}`);
}
