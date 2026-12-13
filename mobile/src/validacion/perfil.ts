// ¿Qué? Reglas de los datos del perfil: nombre, apellidos, teléfono y asociación.
// ¿Para qué? Son las mismas de la web (fe/src/lib/validacion.ts) y del backend (be/app/schemas/user.py). Antes
//           de estas reglas, «Juan123» o «@@» podían guardarse como nombre.
// ¿Impacto? Si cambia una regla en el backend, hay que cambiarla aquí y en la web. El backend es el que de
//           verdad protege: alguien puede llamar a la API sin pasar por el formulario.
export const NOMBRE_MIN_LENGTH = 2;
export const NOMBRE_MAX_LENGTH = 100;
export const APELLIDOS_MAX_LENGTH = 150;
export const ASOCIACION_MAX_LENGTH = 100;
export const TELEFONO_MAX_LENGTH = 10;

// ¿Qué? Empieza con una letra y sigue con letras, espacios, apóstrofe, punto o guion.
const NOMBRE_REGEX = /^\p{L}[\p{L} '.-]*$/u;
// ¿Qué? Teléfono colombiano: solo dígitos, entre 7 y 10.
const TELEFONO_REGEX = /^\d{7,10}$/;

export type MotivoDeNombre = "requerido" | "corto" | "largo" | "formato";

export function motivoDeNombre(valor: string, maximo: number): MotivoDeNombre | null {
  const texto = valor.trim();
  if (!texto) return "requerido";
  if (texto.length < NOMBRE_MIN_LENGTH) return "corto";
  if (texto.length > maximo) return "largo";
  if (!NOMBRE_REGEX.test(texto)) return "formato";
  return null;
}

// ¿Qué? El teléfono es opcional: vacío es válido; si se escribe, debe tener entre 7 y 10 dígitos.
export function telefonoValido(valor: string): boolean {
  const texto = valor.trim();
  return texto === "" || TELEFONO_REGEX.test(texto);
}

// ¿Qué? Deja solo los dígitos de lo que la persona escribe o pega en el campo de teléfono.
export function soloDigitos(valor: string): string {
  return valor.replace(/\D/g, "");
}
