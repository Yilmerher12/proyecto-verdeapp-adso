import type { PestanaUsuarios } from "@/admin-sistema/reglas";

// ¿Qué? Un aviso interno: «algo cambió con los usuarios» (una cuenta se activó o desactivó, o se invitó a un administrador).
// ¿Para qué? La ficha y los formularios son otras pantallas distintas de la lista del Inicio. Al terminar, la lista debe volver a pedir
//           desde el principio, los totales de las pestañas deben actualizarse y, si hace falta, el Inicio debe mostrar un aviso («Invitación
//           enviada a …») y abrir una pestaña concreta (Administradores).
// ¿Impacto? Es lo mismo que `agenda/estado.ts`: en la app no existe `window`, por eso es una lista de funciones. El Inicio se suscribe
//           al abrirse; si no está abierto, el aviso se pierde y pide los datos al abrirse.
export type CambioDeUsuarios = { mensaje: string | null; pestana?: PestanaUsuarios };
type Oyente = (cambio: CambioDeUsuarios) => void;
const oyentes = new Set<Oyente>();

export function avisarCambioDeUsuario(
  mensaje: string | null = null,
  pestana?: PestanaUsuarios,
): void {
  oyentes.forEach((oyente) => oyente({ mensaje, pestana }));
}

export function alCambiarUsuario(oyente: Oyente): () => void {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
}
