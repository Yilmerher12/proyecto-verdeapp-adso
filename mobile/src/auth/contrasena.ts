import { isAxiosError } from "axios";
import type { TFunction } from "i18next";

import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";
import { guardarTokens } from "@/auth/tokens";

type Respuesta = components["schemas"]["MessageResponse"] | components["schemas"]["TokenResponse"];

// ¿Qué? Cambia la contraseña de la persona con sesión y guarda los tokens nuevos que devuelve el backend.
// ¿Para qué? El backend invalida todas las sesiones de la cuenta al cambiar la contraseña, incluida esta.
//           Como la app manda X-Client: mobile, responde con tokens nuevos en el cuerpo: sin guardarlos, el
//           siguiente pedido fallaría con 401 y la app sacaría a la persona al login justo después del éxito.
// ¿Impacto? Las sesiones abiertas en otros teléfonos o en la web se cierran, y quien cambia la contraseña sigue.
export async function cambiarContrasena(actual: string, nueva: string): Promise<void> {
  const { data } = await api.post<Respuesta>("/api/v1/auth/change-password", {
    current_password: actual,
    new_password: nueva,
  });
  if ("access_token" in data) await guardarTokens(data);
}

// ¿Qué? Convierte el error del cambio en el texto que ve la persona.
// ¿Para qué? Un 400 es «la contraseña actual es incorrecta» (el backend lo escribe en español en `detail`);
//           un 429 es «demasiados intentos» (el límite es 5 por minuto); sin respuesta es «sin conexión».
export function mensajeDelCambio(error: unknown, t: TFunction): string {
  if (!isAxiosError(error)) return t("common.actionError");
  if (!error.response) return t("serverError.message");
  const { status, data } = error.response;
  if (status === 429) return t("common.tooManyRequests");
  return typeof data?.detail === "string" ? data.detail : t("common.actionError");
}
