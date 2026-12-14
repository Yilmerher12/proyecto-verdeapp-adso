// ¿Qué? Un aviso interno: «una cuenta cambió de estado» (se activó o se desactivó).
// ¿Para qué? La ficha de un usuario es otra pantalla distinta de la lista del Inicio. Al activar o desactivar, la lista debe volver a
//           pedir desde el principio y decir qué pasó, y los totales de las pestañas deben actualizarse.
// ¿Impacto? Es lo mismo que `agenda/estado.ts`: en la app no existe `window`, por eso es una lista de funciones. El Inicio se suscribe
//           al abrirse; si no está abierto, el aviso se pierde y pide los datos al abrirse.
type Oyente = (mensaje: string | null) => void;
const oyentes = new Set<Oyente>();

export function avisarCambioDeUsuario(mensaje: string | null = null): void {
  oyentes.forEach((oyente) => oyente(mensaje));
}

export function alCambiarUsuario(oyente: Oyente): () => void {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
}
