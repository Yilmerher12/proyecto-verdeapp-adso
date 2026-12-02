import { AxiosError, type InternalAxiosRequestConfig } from "axios";

import { api } from "@/api/cliente";

// ¿Qué? Ayudante para las pruebas: hace que el cliente de peticiones responda lo que cada prueba necesita,
//       sin llamar a ningún backend.
// ¿Para qué? axios tiene un "adaptador": la pieza que de verdad hace la petición. Se cambia por una función
//           que decide la respuesta y que guarda cada petición en `llamadas` para poder revisarlas.
// ¿Impacto? Vive en src/test-utils y no en src/__tests__ porque Jest trata como prueba cualquier archivo de
//           __tests__. Solo lo importan las pruebas; la app no lo usa.
export type Respuesta = { status: number; data?: unknown } | "sin-conexion";

export const llamadas: InternalAxiosRequestConfig[] = [];

export function simular(responder: (config: InternalAxiosRequestConfig) => Respuesta) {
  api.defaults.adapter = async (config) => {
    llamadas.push(config);
    const respuesta = responder(config);
    // "sin-conexion" imita un teléfono sin red: axios falla sin ninguna respuesta del servidor.
    if (respuesta === "sin-conexion") {
      throw new AxiosError("Network Error", "ERR_NETWORK", config, {});
    }
    const { status, data = {} } = respuesta;
    const completa = { data, status, statusText: "", headers: {}, config };
    if (status >= 400) throw new AxiosError("falló", String(status), config, null, completa);
    return completa;
  };
}

export function reiniciarLlamadas() {
  llamadas.length = 0;
}

export function esRuta(config: InternalAxiosRequestConfig, fragmento: string): boolean {
  return !!config.url?.includes(fragmento);
}
