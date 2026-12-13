import { isAxiosError } from "axios";
import type { TFunction } from "i18next";

// ¿Qué? Convierte el error de una petición en el texto que ve la persona: sin respuesta del servidor, demasiadas
//       peticiones, el motivo que escribió el backend en `detail`, o el texto de `alternativo`.
// ¿Para qué? Es `motivoDelServidor` de la web. Así el Residente que reporta el SHUT ve «El SHUT ya fue reportado» y
//           no un «Error» genérico.
// ¿Impacto? El `detail` del backend llega en español aunque el teléfono esté en inglés (igual que en la web).
export function mensajeDeError(error: unknown, alternativo: string, t: TFunction): string {
  if (!isAxiosError(error)) return alternativo;
  if (!error.response) return t("serverError.message");
  if (error.response.status === 429) return t("common.tooManyRequests");
  const detalle = error.response.data?.detail;
  return typeof detalle === "string" ? detalle : alternativo;
}
