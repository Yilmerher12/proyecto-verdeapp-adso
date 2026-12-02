import * as SecureStore from "expo-secure-store";

import type { components } from "@/api/esquema-api";

// ¿Qué? Los dos tokens de sesión que entrega el backend: el de acceso (dura 15 minutos y va en cada
//       petición) y el de renovación (dura 7 días y sirve una sola vez para pedir un par nuevo).
// ¿Para qué? Es la prueba de quién eres. En la web la guarda el navegador en cookies; en la app la
//           guardamos nosotros, siempre en expo-secure-store (almacén cifrado de Android y de iPhone) y
//           nunca en un almacenamiento común.
// ¿Impacto? El tipo sale de TokenResponse en be/openapi.json (`pnpm generate:api`); de ahí se toman solo
//           los dos tokens, porque `token_type` ("bearer") no se guarda. Los nombres son los mismos que
//           devuelve el backend, para poder guardar la respuesta tal cual.
export type Tokens = Pick<components["schemas"]["TokenResponse"], "access_token" | "refresh_token">;

// ¿Qué? Nombres con los que se guardan en el almacén seguro. Solo admite letras, números, "." "-" y "_".
const CLAVE_ACCESO = "verdeapp.access_token";
const CLAVE_RENOVACION = "verdeapp.refresh_token";

// ¿Qué? Devuelve los tokens guardados, o null si no hay sesión (falta alguno de los dos).
// ¿Impacto? En la web expo-secure-store no existe y esta función lanza un error: la sesión de la app
//           solo funciona en Android y en iPhone.
export async function leerTokens(): Promise<Tokens | null> {
  const [access_token, refresh_token] = await Promise.all([
    SecureStore.getItemAsync(CLAVE_ACCESO),
    SecureStore.getItemAsync(CLAVE_RENOVACION),
  ]);
  return access_token && refresh_token ? { access_token, refresh_token } : null;
}

export async function guardarTokens(tokens: Tokens): Promise<void> {
  await Promise.all([
    SecureStore.setItemAsync(CLAVE_ACCESO, tokens.access_token),
    SecureStore.setItemAsync(CLAVE_RENOVACION, tokens.refresh_token),
  ]);
}

// ¿Qué? Borra los dos tokens: es "cerrar la sesión" en el teléfono.
export async function borrarTokens(): Promise<void> {
  await Promise.all([
    SecureStore.deleteItemAsync(CLAVE_ACCESO),
    SecureStore.deleteItemAsync(CLAVE_RENOVACION),
  ]);
}
