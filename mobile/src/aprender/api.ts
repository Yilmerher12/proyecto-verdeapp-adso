// ¿Qué? Peticiones de «Aprende a reciclar» (issue #963): las mismas que usa la web.
// ¿Para qué? Tener en un solo archivo las direcciones y los tipos que salen de `be/openapi.json`.
// ¿Impacto? El servidor elige las preguntas y califica; la app nunca recibe cuál es la respuesta correcta.
import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";

export type ContenidoEducativo = components["schemas"]["ContenidoEducativoResponse"];
export type Categoria = components["schemas"]["CategoriaEducativaResponse"];
export type Quiz = components["schemas"]["QuizResponse"];
export type Resultado = components["schemas"]["ResultadoQuizResponse"];
export type Auditoria = components["schemas"]["AuditoriasListResponse"]["items"][number];

const BASE = "/api/v1/contenido-educativo";

export const listarContenido = async () => (await api.get<ContenidoEducativo[]>(BASE)).data;
export const listarCategorias = async () =>
  (await api.get<Categoria[]>("/api/v1/categorias-educativas")).data;
export const listarVistos = async () =>
  (await api.get<components["schemas"]["VistosResponse"]>(`${BASE}/vistos`)).data.ids;
export const ultimaAuditoria = async () => {
  const { data } = await api.get<components["schemas"]["AuditoriasListResponse"]>(
    "/api/v1/auditorias-conjunto/historial",
    { params: { limit: 1, offset: 0 } },
  );
  return data.items[0] ?? null;
};
export type Repaso = components["schemas"]["RepasoResponse"];
/** Lecciones que pide repasar la última auditoría y cuáles faltan. */
export const obtenerRepaso = async () => (await api.get<Repaso>(`${BASE}/repaso`)).data;

export const registrarBusqueda = (termino: string) =>
  api.post("/api/v1/busquedas-sin-resultado", { termino });
export const obtenerQuiz = async (id: string) => (await api.get<Quiz>(`${BASE}/${id}/quiz`)).data;
export const enviarQuiz = async (
  id: string,
  respuestas: components["schemas"]["RespuestaQuiz"][],
) => (await api.post<Resultado>(`${BASE}/${id}/quiz`, { respuestas })).data;
