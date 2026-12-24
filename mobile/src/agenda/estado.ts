import type { ItemAgenda } from "@/agenda/reglas";

// ¿Qué? El aviso interno de la Agenda: la hoja de un tema, el formulario y la hoja «Descargar» le dicen a la lista qué cambió.
// ¿Para qué? Al agregar, archivar, restaurar o eliminar, la lista debe volver a pedir desde el principio y decir qué pasó
//           («Tema archivado»).
// ¿Impacto? Es lo mismo que `comunicados/admin.ts`: en la app no existe `window`, por eso es una lista de funciones. La lista se
//           suscribe al abrirse; si no está abierta, el aviso se pierde y pide los datos al abrirse.
export type CambioDeAgenda = {
  mensaje: string | null;
  // ¿Qué? Un tema que se acaba de archivar, para ofrecer «Deshacer» unos segundos.
  archivado?: ItemAgenda;
  // ¿Qué? A qué pestaña cambia la lista después del cambio (un tema restaurado vuelve a «Por tratar»).
  vista?: "pendientes" | "archivadas";
};

type Oyente = (cambio: CambioDeAgenda) => void;
const oyentes = new Set<Oyente>();

export function avisarCambioDeAgenda(
  mensaje: string | null = null,
  extra: Omit<CambioDeAgenda, "mensaje"> = {},
): void {
  oyentes.forEach((oyente) => oyente({ mensaje, ...extra }));
}

export function alCambiarAgenda(oyente: Oyente): () => void {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
}
