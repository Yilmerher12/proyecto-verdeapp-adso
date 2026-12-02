import { isAxiosError } from "axios";
import type { TFunction } from "i18next";

// ¿Qué? Convierte el error de un intento de login en el texto que se le muestra al usuario.
// ¿Para qué? Un 401 es "correo o contraseña incorrectos"; sin respuesta es "no hay conexión"; un 429 es
//           "demasiados intentos" (el login permite 10 por minuto). Es lo que hace la pantalla de login
//           de la web.
// ¿Impacto? Los mensajes que escribe el backend en `detail` vienen siempre en español, aunque el teléfono
//           esté en inglés. Los demás textos sí salen del idioma del teléfono.
export function mensajeDelLogin(error: unknown, t: TFunction): string {
  if (!isAxiosError(error)) return t("common.actionError");
  if (!error.response) return t("serverError.message");

  const { status, data } = error.response;
  if (status === 401) return t("auth.login.errorDefault");
  if (status === 429) return t("common.tooManyRequests");
  return typeof data?.detail === "string" ? data.detail : t("common.actionError");
}
