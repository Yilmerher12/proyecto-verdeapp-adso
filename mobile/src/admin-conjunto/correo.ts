// ¿Qué? Las reglas del correo del reciclador que se invita: hasta 255 caracteres y con forma de correo.
// ¿Para qué? Es la validación de `InvitarRecicladorModal.tsx` de la web (`CORREO_MAX_LENGTH` y `CORREO_REGEX` de
//           `fe/src/lib/validacion.ts`).
// ¿Impacto? Si el backend cambia el tope o la regla, hay que cambiarlos aquí también. El backend vuelve a validar el correo.
export const CORREO_MAX_LENGTH = 255;
const CORREO_REGEX = /\S+@\S+\.\S+/;

export const correoValido = (texto: string): boolean => CORREO_REGEX.test(texto.trim());
