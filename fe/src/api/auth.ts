/**
 * Archivo: api/auth.ts
 * Descripción: Cliente HTTP para los endpoints de autenticación del backend.
 * ¿Para qué? Encapsular todas las llamadas HTTP de auth en funciones reutilizables.
 *           Los componentes y contexts llaman estas funciones en lugar de hacer fetch directo.
 * ¿Impacto? Centraliza la lógica de comunicación con la API — si un endpoint cambia,
 *           solo se modifica este archivo, no todos los componentes.
 */

import api from "./axios";
import type {
  ChangePasswordRequest,
  ForgotPasswordRequest,
  LoginRequest,
  MessageResponse,
  PerfilResponse,
  RegisterRequest,
  ResetPasswordRequest,
  UserResponse,
} from "@/types/auth";

// ¿Qué? Prefijo de los endpoints de auth definido en el backend.
// ¿Para qué? Evitar repetir "/api/v1/auth" en cada función.
// ¿Impacto? Si el backend cambia el prefijo, solo se modifica esta constante.
const AUTH_PREFIX = "/api/v1/auth";
const USERS_PREFIX = "/api/v1/users";

/**
 * ¿Qué? Registra un nuevo usuario en el sistema.
 * ¿Para qué? Enviar POST /api/v1/auth/register con email, nombre y contraseña.
 * ¿Impacto? Issue #373: solo devuelve un mensaje, nunca datos del usuario —
 *           el backend responde igual si el correo ya tenía cuenta, para no
 *           revelar qué correos están registrados.
 */
export async function registerUser(data: RegisterRequest): Promise<MessageResponse> {
  const response = await api.post<MessageResponse>(`${AUTH_PREFIX}/register`, data);
  return response.data;
}

/**
 * ¿Qué? Autentica un usuario. El backend deja el access y el refresh token
 *       guardados como cookies httpOnly (RNF-001.9) — esta función nunca
 *       llega a ver su valor, solo confirma que el login salió bien.
 * ¿Para qué? Enviar POST /api/v1/auth/login con email y contraseña.
 * ¿Impacto? Después de esto, AuthContext llama a getMe() para traer los
 *           datos del usuario — la cookie ya viaja sola en esa petición.
 */
export async function loginUser(data: LoginRequest): Promise<MessageResponse> {
  const response = await api.post<MessageResponse>(`${AUTH_PREFIX}/login`, data);
  return response.data;
}

/**
 * ¿Qué? Renueva la sesión usando el refresh token que ya vive en la cookie
 *       httpOnly — no hace falta mandar nada en el cuerpo de la petición.
 * ¿Para qué? Mantener la sesión activa cuando el access token expira (cada 15 min).
 * ¿Impacto? Si el refresh token también expiró (7 días), el usuario debe hacer login de nuevo.
 */
export async function refreshToken(): Promise<MessageResponse> {
  const response = await api.post<MessageResponse>(`${AUTH_PREFIX}/refresh`);
  return response.data;
}

/**
 * ¿Qué? Cierra la sesión de verdad en el servidor (HU-008/RQF-007).
 * ¿Para qué? Enviar POST /api/v1/auth/logout — el access y el refresh
 *           token viajan solos en las cookies httpOnly, así que no hace
 *           falta mandar ningún dato en el cuerpo de la petición.
 * ¿Impacto? El backend revoca ambos tokens: aunque alguien los hubiera
 *           copiado antes del logout, dejan de funcionar de inmediato, en
 *           vez de seguir siendo válidos hasta que expiren solos.
 */
export async function logoutUser(): Promise<MessageResponse> {
  const response = await api.post<MessageResponse>(`${AUTH_PREFIX}/logout`);
  return response.data;
}

/**
 * ¿Qué? Cambia la contraseña del usuario autenticado.
 * ¿Para qué? Enviar POST /api/v1/auth/change-password con la contraseña actual y la nueva.
 * ¿Impacto? Requiere que el usuario conozca su contraseña actual (seguridad adicional).
 */
export async function changePassword(data: ChangePasswordRequest): Promise<MessageResponse> {
  const response = await api.post<MessageResponse>(`${AUTH_PREFIX}/change-password`, data);
  return response.data;
}

/**
 * ¿Qué? Solicita un email de recuperación de contraseña.
 * ¿Para qué? Enviar POST /api/v1/auth/forgot-password con el email del usuario.
 * ¿Impacto? El backend envía un email con un enlace de reset (si el email existe).
 *           La respuesta siempre es la misma para no revelar si el email está registrado.
 */
export async function forgotPassword(data: ForgotPasswordRequest): Promise<MessageResponse> {
  const response = await api.post<MessageResponse>(`${AUTH_PREFIX}/forgot-password`, data);
  return response.data;
}

/**
 * ¿Qué? Restablece la contraseña usando un token de recuperación.
 * ¿Para qué? Enviar POST /api/v1/auth/reset-password con el token del email y la nueva contraseña.
 * ¿Impacto? El token se marca como usado — no puede reutilizarse.
 */
export async function resetPassword(data: ResetPasswordRequest): Promise<MessageResponse> {
  const response = await api.post<MessageResponse>(`${AUTH_PREFIX}/reset-password`, data);
  return response.data;
}

/**
 * ¿Qué? Verifica la dirección de email usando el token recibido en el correo de registro.
 * ¿Para qué? Enviar POST /api/v1/auth/verify-email con el token UUID del enlace de verificación.
 * ¿Impacto? Activa is_email_verified=True en la BD — sin esto el usuario no puede iniciar sesión.
 */
export async function verifyEmail(token: string): Promise<MessageResponse> {
  const response = await api.post<MessageResponse>(`${AUTH_PREFIX}/verify-email`, { token });
  return response.data;
}

/**
 * ¿Qué? Obtiene el perfil del usuario autenticado.
 * ¿Para qué? Enviar GET /api/v1/users/me con el access token en el header.
 * ¿Impacto? Se usa al cargar la app para verificar si el usuario está logueado.
 */
export async function getMe(): Promise<PerfilResponse> {
  const response = await api.get<PerfilResponse>(`${USERS_PREFIX}/me`);
  return response.data;
}

/**
 * ¿Qué? Actualiza el idioma preferido del usuario en el backend (i18n).
 * ¿Para qué? Enviar PATCH /api/v1/users/me/locale con el nuevo locale.
 *           Sincroniza la preferencia de idioma entre localStorage (cliente) y la BD (servidor).
 * ¿Impacto? Al iniciar sesión desde otro dispositivo, el response incluirá
 *           el locale guardado y el frontend aplicará el idioma correcto automáticamente.
 *           Si falla (error de red o token expirado), el cambio en la UI ya se aplicó
 *           — el frontend no debe revertirlo por este error.
 *
 * Concepto i18n pedagógico:
 *   Esta función es el puente entre el frontend (i18next + localStorage) y el backend (BD).
 *   El contrato es simple: { locale: "es" } o { locale: "en" }.
 */
export async function updateLocale(locale: string): Promise<UserResponse> {
  const response = await api.patch<UserResponse>(`${USERS_PREFIX}/me/locale`, { locale });
  return response.data;
}
