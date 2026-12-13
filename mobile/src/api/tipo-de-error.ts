import { isAxiosError } from "axios";

// ¿Qué? Clasifica el error de una petición para decidir qué estado mostrar (ver EstadoDeError).
// ¿Para qué? Un 403 se explica como «sin permiso»; un 5xx, como «el servidor falló»; si no hubo respuesta es
//           «sin conexión» (la franja roja ya lo avisa). Todo lo demás es «otro» (un 404, por ejemplo).
export type TipoDeError = "sin-conexion" | "sin-permiso" | "servidor" | "otro";

export function tipoDeError(error: unknown): TipoDeError {
  if (!isAxiosError(error)) return "otro";
  if (!error.response) return "sin-conexion";
  if (error.response.status === 403) return "sin-permiso";
  if (error.response.status >= 500) return "servidor";
  return "otro";
}
