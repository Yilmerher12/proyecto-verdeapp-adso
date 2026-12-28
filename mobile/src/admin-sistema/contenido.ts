// ¿Qué? Categorías, módulos y calificaciones que ve el Administrador del Sistema en la app (issue #959).
// ¿Para qué? Las pantallas comparten las peticiones y se avisan entre sí cuando algo cambia.
import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";

export type Categoria = components["schemas"]["CategoriaEducativaResponse"];
export type CategoriaEntrada = components["schemas"]["CategoriaEducativaEntrada"];
export type Modulo = components["schemas"]["ContenidoEducativoResponse"];
export type Calificacion = components["schemas"]["AuditoriaAdminResponse"];
export type PaginaDeCalificaciones = components["schemas"]["AuditoriasAdminListResponse"];

export const CATEGORIA_TEXTO_MAX = 255;
const RUTA = "/api/v1/categorias-educativas";

export const pedirCategorias = async () => (await api.get<Categoria[]>(RUTA)).data;
export const pedirModulos = async () =>
  (await api.get<Modulo[]>("/api/v1/contenido-educativo")).data;
export const eliminarCategoria = (id: string) => api.delete(`${RUTA}/${id}`);
export const guardarCategoria = (datos: CategoriaEntrada, id?: string) =>
  id ? api.put(`${RUTA}/${id}`, datos) : api.post(RUTA, datos);
export const pedirCalificaciones = async (params: Record<string, unknown>) =>
  (await api.get<PaginaDeCalificaciones>("/api/v1/auditorias-conjunto/admin", { params })).data;

// ¿Qué? Misma comparación que el backend: sin distinguir mayúsculas, tildes ni espacios de más.
const normalizar = (texto: string) =>
  texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

export const categoriaRepetida = (nombre: string, otras: string[]) =>
  otras.find((o) => normalizar(o) === normalizar(nombre)) ?? null;

// ¿Qué? El texto de una lección sin las marcas de Markdown ni las imágenes, para leerlo en el teléfono.
// ¿Impacto? La app aún no dibuja Markdown (llega con las lecciones del Residente); así no salen símbolos sueltos.
export const textoPlano = (markdown: string) =>
  markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\*\*|^#+\s*/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

// ¿Qué? Lo abierto en las pantallas de detalle: el servidor no deja pedir una calificación suelta a este rol.
let calificacion: Calificacion | null = null;
export const elegirCalificacion = (elegida: Calificacion) => (calificacion = elegida);
export const calificacionElegida = () => calificacion;
