// ¿Qué? Qué requisito de la contraseña nueva falta, o null si ya cumple todos.
// ¿Para qué? Es la misma regla que el backend (be/app/schemas/user.py) y que la web (lib/passwordStrength.ts):
//           8 caracteres o más, una mayúscula, una minúscula y un número. El símbolo especial no se exige.
// ¿Impacto? Devuelve un código y no un texto: cada pantalla lo traduce con sus claves de i18n. Si el backend
//           cambia la regla, hay que cambiar esta función y la de la web.
export type ErrorDeContrasena = "corta" | "sin-mayuscula" | "sin-minuscula" | "sin-numero";

export function errorDeContrasena(password: string): ErrorDeContrasena | null {
  if (password.length < 8) return "corta";
  if (!/[A-Z]/.test(password)) return "sin-mayuscula";
  if (!/[a-z]/.test(password)) return "sin-minuscula";
  if (!/\d/.test(password)) return "sin-numero";
  return null;
}
