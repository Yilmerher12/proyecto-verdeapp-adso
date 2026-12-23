// ¿Qué? Regla del correo: algo@algo.algo, con un máximo de 255 caracteres.
// ¿Para qué? Es la misma de la web (fe/src/lib/validacion.ts) y el backend rechaza lo demás con un 422.
//           Lo usan «Olvidé mi contraseña» y el registro.
// ¿Impacto? Solo mira el formato, no si el correo existe: eso lo decide el backend.
export const CORREO_MAX_LENGTH = 255;
const CORREO_REGEX = /\S+@\S+\.\S+/;

export function correoValido(valor: string): boolean {
  return CORREO_REGEX.test(valor.trim());
}
