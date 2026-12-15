// ¿Qué? `create` de axios se importa como `crearCliente`.
// ¿Para qué? Escribir axios.create(...) da la advertencia import/no-named-as-default-member de eslint, igual
//           que i18n.use en src/i18n/index.ts. Con otro nombre no hace falta desactivar ninguna regla.
import { create as crearCliente, isAxiosError, type InternalAxiosRequestConfig } from "axios";

import { marcarConexion } from "@/api/conexion";
import { borrarTokens, guardarTokens, leerTokens, type Tokens } from "@/auth/tokens";

// ¿Qué? Dirección del backend. Sale de la variable EXPO_PUBLIC_API_URL (Expo solo publica a la app las
//       variables que empiezan por EXPO_PUBLIC_); si no existe, se usa el backend local.
// ¿Para qué? En un teléfono "localhost" es el propio teléfono, no tu computador: para probar contra el
//           backend local hay que poner la IP del computador (EXPO_PUBLIC_API_URL=http://192.168.20.22:8000).
// ¿Impacto? Es el equivalente de VITE_API_URL en fe/src/api/axios.ts.
// ¿Impacto? Se le quitan las barras del final: así una dirección escrita con "/" al final no deja
//           "//uploads/..." al armar la dirección de un archivo.
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8000").replace(
  /\/+$/,
  "",
);

// ¿Qué? Cliente de peticiones (axios) que usa toda la app para hablar con el backend.
// ¿Para qué? Manda siempre la cabecera X-Client: mobile (el backend solo la mira en login y refresh:
//           con ella entrega los tokens en el cuerpo de la respuesta) y, en cada petición, el token de
//           acceso en Authorization: Bearer. La web no hace esto último: el navegador manda sus cookies solo.
// ¿Impacto? El timeout de 10 segundos es el mismo de la web.
export const api = crearCliente({
  baseURL: API_URL,
  timeout: 10000,
  headers: { "X-Client": "mobile" },
});

api.interceptors.request.use(async (config) => {
  const tokens = await leerTokens();
  if (tokens) config.headers.Authorization = `Bearer ${tokens.access_token}`;
  return config;
});

// ¿Qué? Anota si el servidor contestó: una petición sin respuesta (sin red, servidor apagado o tiempo agotado)
//       prende la franja de «sin conexión»; cualquier respuesta, incluso un error, la apaga.
// ¿Impacto? Va ANTES del interceptor de renovación: así el resultado de la petición repetida tras renovar la
//           sesión también cuenta. Una petición cancelada a propósito no cuenta.
//           Una petición de LECTURA (GET) que falla sin respuesta se repite UNA vez antes de dar el aviso (issue #825): el Wi-Fi
//           del teléfono pierde paquetes de vez en cuando y casi siempre la segunda sale bien. Solo los GET: repetir un POST,
//           PUT o DELETE podría duplicar una acción (dos invitaciones, dos comentarios). Si la segunda también falla, ahí sí
//           se prende la franja.
type ConfigConReintentoDeRed = InternalAxiosRequestConfig & { _reintentoDeRed?: boolean };

api.interceptors.response.use(
  (respuesta) => {
    marcarConexion(true);
    return respuesta;
  },
  (error) => {
    if (isAxiosError(error) && error.code !== "ERR_CANCELED") {
      const config: ConfigConReintentoDeRed | undefined = error.config;
      if (!error.response && config?.method?.toLowerCase() === "get" && !config._reintentoDeRed) {
        config._reintentoDeRed = true;
        return api.request(config);
      }
      marcarConexion(!!error.response);
    }
    throw error;
  },
);

// ¿Qué? Rutas donde un 401 NO significa "venció el token de acceso", así que no se intenta renovar.
// ¿Para qué? En /auth/login un 401 es "contraseña incorrecta"; renovar desde /auth/refresh o
//           /auth/logout sería un ciclo sin fin. Es la misma lista de fe/src/api/axios.ts.
const RUTAS_SIN_RENOVACION = ["/auth/login", "/auth/register", "/auth/refresh", "/auth/logout"];

function esRutaSinRenovacion(url: string | undefined): boolean {
  return !!url && RUTAS_SIN_RENOVACION.some((ruta) => url.includes(ruta));
}

// ¿Qué? Función que avisa a la app que la sesión terminó sin que el usuario lo pidiera (el token de
//       renovación venció, fue revocado o es de antes de un cambio de contraseña).
// ¿Para qué? Que la pantalla vuelva al login. Quien muestra las pantallas la registra al abrir la app.
let alExpirarSesion: (() => void) | null = null;

export function registrarAlExpirarSesion(funcion: (() => void) | null): void {
  alExpirarSesion = funcion;
}

// ¿Qué? La renovación que está en curso, compartida por todas las peticiones que fallen con 401 a la vez.
// ¿Para qué? Cada token de renovación sirve UNA sola vez. Al abrir una pantalla salen varias peticiones
//           juntas: si cada una llamara a /auth/refresh, la primera gastaría el token y las demás fallarían
//           y sacarían al usuario. Con esto solo la primera renueva y las demás esperan ese resultado.
// ¿Impacto? En la web hay un candado más (navigator.locks) por las varias pestañas; la app solo tiene
//           una ventana, así que no hace falta.
let renovacionEnCurso: Promise<boolean> | null = null;

async function renovar(): Promise<boolean> {
  const tokens = await leerTokens();
  if (!tokens) return false;
  try {
    const { data } = await api.post<Tokens>("/api/v1/auth/refresh", {
      refresh_token: tokens.refresh_token,
    });
    await guardarTokens(data);
    return true;
  } catch {
    return false;
  }
}

function renovarUnaVez(): Promise<boolean> {
  renovacionEnCurso ??= renovar().finally(() => {
    renovacionEnCurso = null;
  });
  return renovacionEnCurso;
}

type ConfigConReintento = InternalAxiosRequestConfig & { _reintentado?: boolean };

// ¿Qué? Cuando el backend responde 401 en una petición normal y hay tokens guardados, renueva la sesión y
//       repite la petición UNA vez. Si no se puede renovar, borra los tokens y avisa que la sesión terminó.
// ¿Para qué? Que la sesión dure lo que debe (hasta 7 días sin usar la app) sin que el usuario note nada.
// ¿Impacto? Una petición enviada con el token viejo que falle justo después de que otra ya renovó provoca
//           una segunda renovación, que también funciona (usa el token de renovación nuevo).
api.interceptors.response.use(undefined, async (error) => {
  const config: ConfigConReintento | undefined = error.config;
  if (
    error.response?.status === 401 &&
    config &&
    !config._reintentado &&
    !esRutaSinRenovacion(config.url) &&
    (await leerTokens())
  ) {
    config._reintentado = true;
    if (await renovarUnaVez()) return api.request(config);
    await borrarTokens();
    alExpirarSesion?.();
  }
  throw error;
});
